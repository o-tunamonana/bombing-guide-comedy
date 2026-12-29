import assert from 'node:assert/strict';
import {createGame,CHAIR_BOUNCE,STAFF_FIRST,STAFF_INTERVAL} from '../src/core.mjs';
let g=createGame({seed:7}),s=g.s;
const advance=(secs,input)=>{for(let i=0;i<Math.round(secs/.025);i++)g.step(.025,input)};
assert.equal(s.audience.length,35);assert.equal(s.chairs.length,35);assert.ok([2,3].includes(s.genuineCount));
g.introDone();s.staffNext=Infinity;
let a=s.audience.find(a=>!a.genuine);Object.assign(s.player,{x:a.x,z:a.z+1.25,yaw:0,pitch:-.2,eye:1.81});assert.ok(g.attack());advance(.2);assert.equal(s.score,1);assert.equal(a.state,'soul');advance(.4);g.attack();advance(.2);assert.equal(s.score,1);
Object.assign(s.player,{x:5.5,z:4.6,yaw:0,pitch:0,vx:0,vz:0});advance(4,{x:0,y:1});assert.ok(s.player.z>=-8.18);assert.ok(s.player.z<-7.7);advance(4,{x:1,y:0});assert.ok(s.player.x<=6.22);assert.ok(s.player.x>6);
let zones=[];for(let i=1;i<=8;i++){let h=createGame({seed:i});h.introDone();let n=h.s.npcs.find(n=>n.key==='staff');Object.assign(h.s.player,{x:n.x,z:n.z+1,yaw:0});assert.ok(h.interact());h.choose('staff');let a=h.s.arena;zones.push(a.zone);assert.ok(a.zone>=0&&a.zone+a.width<=1);h.s.now=a.phaseAt+(a.zone+a.width/2)*a.duration;assert.ok(a.weapon==='sign'?h.attack():h.dodge());assert.equal(a.hits,1)}
assert.ok(new Set(zones).size>1);
g=createGame({seed:12});s=g.s;g.introDone();s.staffNext=Infinity;for(let a of s.audience.filter(a=>a.genuine)){Object.assign(s.player,{x:a.x,z:a.z+1,yaw:0});assert.ok(g.interact());g.choose('thank')};assert.equal(s.found,s.genuineCount);g.interact();g.choose('happy');assert.equal(s.mode,'happy');
g=createGame({seed:1});s=g.s;g.introDone();s.staffNext=Infinity;advance(151);assert.equal(s.mode,'end');assert.equal(s.clock,0);
console.log('PASS: seat counts, hit and deduplication, expanded side/rear travel, walls, random counter windows, genuine dialogue, hidden ending, 150-second countdown');

let slow=createGame({seed:9});slow.introDone();slow.s.staffNext=Infinity;slow.step(.05,{x:0,y:0},2);assert.equal(slow.s.clock,148);console.log('PASS: countdown measures elapsed time even at low FPS');

// Physics, rapid paper throws and dialogue timing checks.
const fresh=(opts={})=>{const g=createGame({seed:17,...opts});g.introDone();g.s.staffNext=Infinity;return g};
const tick=(g,t,input={x:0,y:0})=>{for(let i=0;i<Math.ceil(t/.01);i++)g.step(.01,input)};
let cgame=fresh();let cs=cgame.s,c=cs.chairs[3];Object.assign(cs.player,{x:c.x,z:c.z+.77,yaw:0,pitch:-.3,vx:0,vz:0});tick(cgame,.22,{x:0,y:1});assert.equal(c.state,'fly');assert.ok(c.y>0);tick(cgame,3.3);assert.equal(c.state,'rest');assert.ok(c.bounces>=1);assert.equal(c.y,0);assert.ok(Math.abs(c.x)<=5.95&&c.z>=-7.75&&c.z<=3.8);assert.equal(cs.audience[c.id].state,'flee');assert.ok(cs.chairs.some(c=>c.state==='rest'));
let dgame=fresh();assert.ok(dgame.dodge(),'dodge is available immediately');assert.equal(dgame.dodge(),false);let pz=dgame.s.player.z;tick(dgame,.23);assert.ok(dgame.s.player.z>pz);tick(dgame,.8);assert.ok(dgame.dodge());
let protect=fresh();let ga=protect.s.audience.find(a=>a.genuine);Object.assign(protect.s.player,{x:ga.x,z:ga.z+.9,yaw:0,pitch:-.35,eye:1.81});assert.ok(protect.attack());tick(protect,.25);assert.equal(protect.s.score,0);assert.equal(ga.state,'sit');assert.ok(protect.drain().some(e=>e.type==='protected'));
const duel=(difficulty='normal')=>{let g=fresh({difficulty}),n=g.s.npcs.find(n=>n.key==='peer');Object.assign(g.s.player,{x:n.x,z:n.z+1,yaw:0});assert.ok(g.interact());assert.ok(g.choose('peer'));return g};
// Freeze the target only in these batch tests so every aimed paper can hit.
const aimPeer=g=>{const p=g.s.player,a=g.s.arena,e=a.enemy,d=Math.hypot(e.x-p.x,e.z-p.z);p.yaw=Math.atan2(p.x-e.x,p.z-e.z);p.pitch=Math.atan2(1.22-(p.eye-.12)+.5*4.6*(d/21)**2,d);a.stunUntil=g.s.now+1;assert.ok(g.paperPreview()?.valid)};
for(const difficulty of ['easy','normal','hard']){
 const g=duel(difficulty),s=g.s,p=s.player;
 p.yaw=Math.PI;assert.equal(g.paperPreview().valid,false);assert.ok(g.attack());const first=s.projectiles[0],direction=[first.dx,first.dz];
 tick(g,.04);assert.deepEqual([first.dx,first.dz],direction);assert.ok(first.z>p.z);
 tick(g,.6);assert.equal(s.arena.hits,0);assert.equal(s.peerHitsTotal,0);assert.equal(s.score,0);assert.equal(s.projectiles.length,0);
 aimPeer(g);p.pitch=.65;assert.equal(g.paperPreview().valid,false);g.attack();tick(g,1);assert.equal(s.arena.hits,0);assert.equal(s.projectiles.length,0);
 aimPeer(g);for(let i=0;i<4;i++)assert.ok(g.attack());p.yaw+=Math.PI;for(let i=0;i<3;i++)assert.ok(g.attack());
 assert.equal(s.projectiles.length,7);tick(g,.75);assert.equal(s.arena.hits,4);assert.equal(s.peerHitsTotal,4);assert.equal(s.score,10);assert.equal(s.projectiles.length,0);
 assert.ok(g.exitPeer());assert.equal(g.paperPreview(),null);
}
console.log('PASS all difficulties: manual yaw/pitch, away/high shots miss, no homing, aimed burst hits precisely, mixed volley counts actual hits');
let peer=duel();let ps=peer.s;
aimPeer(peer);for(let i=0;i<10;i++)assert.ok(peer.attack());assert.equal(ps.projectiles.length,10);tick(peer,.5);
assert.equal(ps.arena.hits,10);assert.equal(ps.projectiles.length,0);assert.equal(ps.mode,'peer');assert.equal(ps.score,10);assert.equal(ps.peerDone,true);
aimPeer(peer);for(let i=0;i<20;i++)assert.ok(peer.attack());tick(peer,.75);assert.equal(ps.arena.hits,30);assert.equal(ps.overlay.lines[0],'我帮你改稿，你别搞我了行吗？');assert.equal(ps.projectiles.length,0);assert.deepEqual(ps.overlay.choices.map(c=>c.label),['放过你了','你改的啥！不行！']);
assert.ok(Math.hypot(ps.arena.enemy.x-ps.player.x,ps.arena.enemy.z-ps.player.z)<=1.36);
const peerPaused={elapsed:ps.arena.elapsed,clock:ps.clock,now:ps.now,enemy:{...ps.arena.enemy}};
peer.step(.05,{x:1,y:1},100);assert.equal(ps.arena.elapsed,peerPaused.elapsed);assert.equal(ps.clock,peerPaused.clock);assert.equal(ps.now,peerPaused.now);assert.deepEqual(ps.arena.enemy,peerPaused.enemy);assert.equal(peer.attack(),false);assert.equal(peer.paperPreview(),null);assert.equal(peer.exitPeer(),false);
assert.ok(peer.choose('peerContinue'));assert.equal(ps.arena.elapsed,peerPaused.elapsed);assert.equal(ps.arena.hits,30);aimPeer(peer);for(let i=0;i<35;i++)assert.ok(peer.attack());tick(peer,.75);assert.equal(ps.arena.hits,65);assert.equal(ps.peerHitsTotal,65);assert.equal(ps.overlay,null);assert.equal(ps.score,10);
peer.step(.05,{x:0,y:0},20);assert.equal(ps.arena.elapsed,20);assert.equal(ps.overlay.lines[0],'欢乐的时光总是短暂的。但你一会还能来欢乐时光');
const timeoutClock=ps.clock;peer.step(.05,{},30);assert.equal(ps.clock,timeoutClock);assert.ok(peer.choose('return'));assert.equal(ps.mode,'play');assert.equal(ps.projectiles.length,0);
assert.ok(peer.interact());assert.ok(peer.choose('peer'));assert.equal(ps.arena.hits,0);assert.equal(ps.arena.elapsed,0);aimPeer(peer);for(let i=0;i<30;i++)peer.attack();tick(peer,.75);assert.ok(ps.overlay?.peerPlea);assert.ok(peer.choose('return'));assert.equal(ps.mode,'play');assert.equal(ps.score,10);assert.equal(ps.peerHitsTotal,95);
assert.ok(peer.interact());assert.ok(peer.choose('peer'));assert.ok(peer.exitPeer());assert.equal(ps.mode,'play');
console.log('PASS: rapid paper shots, simultaneous hits, one plea per round, both choices, 20s timeout, exact pause/resume, reentry and voluntary exit, one original score reward');
const swapGame=createGame({seed:31});assert.equal(swapGame.swapWeapon(),false);swapGame.introDone();assert.equal(swapGame.swapWeapon(),true);assert.equal(swapGame.s.weapon,'stand');assert.equal(swapGame.swapWeapon(),true);assert.equal(swapGame.s.weapon,'mic');swapGame.attack();assert.equal(swapGame.swapWeapon(),false);console.log('PASS actual weapon switch and swing protection');
for(let seed=1;seed<=12;seed++){let d=createGame({seed});d.introDone();d.s.staffNext=Infinity;const a=d.s.audience.find(a=>a.genuine);Object.assign(d.s.player,{x:a.x,z:a.z+1,yaw:0});assert.ok(d.attack());assert.ok(d.dodge());assert.ok(d.interact());assert.equal(d.s.attack,null);assert.equal(d.s.dodgeUntil,-1);const clock=d.s.clock,pos={...d.s.player};for(let i=0;i<30;i++)d.step(.05,{x:1,y:1});assert.equal(d.s.clock,clock);assert.deepEqual(d.s.player,pos);assert.equal(d.attack(),false);assert.equal(d.dodge(),false);assert.ok(d.choose('thank'));assert.equal(d.choose('thank'),false);assert.equal(d.s.found,1);d.step(.05);assert.ok(d.s.clock<clock);assert.equal(d.s.overlay,null)}console.log('PASS 12 seeded dialogue freezes, no queued attacks/dodges, no double scoring, timer resumes');
// Each swing scores exactly once per actual target. A genuine laugh remains protected.
const multi=fresh();multi.s.audience.forEach(a=>a.state='soul');
const crowd=multi.s.audience.slice(0,7);const coordinates=[[0,-1.25],[1.12,-1.25],[-1.12,-1.25],[1.65,-1.42],[-1.65,-1.42],[0,-2.3],[0,1]];
crowd.forEach((a,i)=>Object.assign(a,{state:'sit',genuine:i===5,x:coordinates[i][0],z:coordinates[i][1]}));
Object.assign(multi.s.player,{x:0,z:0,yaw:0,pitch:-.28,eye:1.81});assert.ok(multi.swapWeapon());assert.ok(multi.attack());tick(multi,.26);
let batch=multi.drain();assert.equal(multi.s.score,5);assert.equal(batch.filter(e=>e.type==='hit').length,5);assert.deepEqual(batch.filter(e=>e.type==='hitBatch').map(e=>[e.count,e.points,e.weapon]),[[5,5,'stand']]);assert.notEqual(crowd[5].state,'soul');assert.notEqual(crowd[6].state,'soul');tick(multi,.8);multi.attack();tick(multi,.26);assert.ok(multi.s.score>=5);assert.ok(multi.drain().filter(e=>e.type==='hit').every(e=>!batch.some(o=>o.type==='hit'&&o.id===e.id)));assert.notEqual(crowd[5].state,'soul');
const double=fresh();double.s.audience.forEach(a=>a.state='soul');double.s.audience.slice(0,3).forEach((a,i)=>Object.assign(a,{state:'sit',genuine:false,x:[-.38,.38,1.44][i],z:-1.45}));Object.assign(double.s.player,{x:0,z:0,yaw:0,pitch:-.28,eye:1.81});assert.ok(double.attack());tick(double,.15);assert.equal(double.s.score,2);assert.deepEqual(double.drain().filter(e=>e.type==='hitBatch').map(e=>[e.count,e.points]),[[2,2]]);assert.equal(double.s.audience[2].state,'flee');
console.log('PASS stand five-hit sweep, genuine protection, behind-target exclusion, no repeat score, mic adjacent double-hit');

// Ending workflow A: clearing the audience is not an ending; only an explicit
// confirmed departure with every genuine audience found can enter happy mode.
const collectGenuine=g=>{
 for(const a of g.s.audience.filter(a=>a.genuine&&!a.found)){
  Object.assign(g.s.player,{x:a.x,z:a.z+1,yaw:0});
  assert.ok(g.interact());assert.ok(g.choose('thank'));
 }
 assert.equal(g.s.found,g.s.genuineCount);
 Object.assign(g.s.player,{x:0,z:5,yaw:0});
};
const clear=fresh();const last=clear.s.audience.find(a=>!a.genuine);
for(const a of clear.s.audience)if(!a.genuine&&a!==last)a.state='soul';
clear.s.score=clear.s.total-1;
Object.assign(clear.s.player,{x:last.x,z:last.z+1.25,yaw:0,pitch:-.2,eye:1.81});
assert.ok(clear.attack());tick(clear,.25);
assert.equal(last.state,'soul');assert.equal(clear.s.score,clear.s.total);
assert.equal(clear.s.mode,'play');assert.equal(clear.s.ending,null);assert.equal(clear.s.overlay.clearRound,1);assert.ok(clear.choose('clearNo'));
const remaining=clear.s.clock;tick(clear,.5);assert.ok(clear.s.clock<remaining);
assert.ok(!clear.drain().some(e=>e.type==='end'));
assert.equal(clear.choose('happy'),false);
clear.end('happy');assert.equal(clear.s.mode,'play');
clear.s.clock=.01;clear.step(.02);assert.equal(clear.s.ending,'time');

for(const seed of [1,12,17,31]){
 const timeout=fresh({seed});collectGenuine(timeout);
 assert.equal(timeout.s.mode,'play');assert.equal(timeout.nearby().kind,'ending');
 assert.equal(timeout.choose('happy'),false);
 timeout.end('happy');assert.equal(timeout.s.ending,null);
 assert.ok(timeout.interact());assert.ok(timeout.choose('stay'));
 const left=timeout.s.clock;tick(timeout,.25);assert.ok(timeout.s.clock<left);
 assert.equal(timeout.s.mode,'play');assert.equal(timeout.s.ending,null);
 // Remaining game interactions are accessible even after unlocking departure.
 const npc=timeout.s.npcs.find(n=>n.key==='mascot');
 Object.assign(timeout.s.player,{x:npc.x,z:npc.z+1,yaw:0});
 assert.equal(timeout.nearby().kind,'mascot');assert.ok(timeout.interact());assert.ok(timeout.choose('close'));
 Object.assign(timeout.s.player,{x:0,z:5,yaw:0});
 assert.equal(timeout.nearby().kind,'ending');
 timeout.s.clock=.01;timeout.step(.02);
 assert.equal(timeout.s.ending,'time');assert.equal(timeout.s.mode,'end');
}
const happy=fresh();collectGenuine(happy);
assert.ok(happy.interact());assert.ok(happy.choose('stay'));
assert.ok(happy.interact());assert.ok(happy.choose('happy'));assert.equal(happy.s.ending,'happy');
const happyClock=happy.s.clock;happy.step(.1,{x:1,y:1},200);happy.end('time');
assert.equal(happy.s.clock,happyClock);assert.equal(happy.s.mode,'happy');
assert.equal(happy.choose('happy'),false);
assert.deepEqual(happy.drain().filter(e=>e.type==='end').map(e=>e.reason),['happy']);
const ko=fresh();collectGenuine(ko);ko.s.hp=0;ko.s.clock=.01;ko.step(.02);
assert.equal(ko.s.ending,'knockout');ko.end('time');assert.equal(ko.s.ending,'knockout');
assert.deepEqual(ko.drain().filter(e=>e.type==='end').map(e=>e.reason),['knockout']);
const partial=fresh();assert.equal(partial.choose('happy'),false);assert.notEqual(partial.nearby()?.kind,'ending');
const invalid=fresh();collectGenuine(invalid);assert.ok(invalid.interact());invalid.s.clock=0;
assert.equal(invalid.choose('happy'),false);assert.equal(invalid.s.ending,null);
assert.ok(invalid.choose('stay'));invalid.step(.01);assert.equal(invalid.s.ending,'time');
console.log('PASS ending workflow A: clear continues, premature/direct happy blocked, found-all timeout normal, stay/reopen, NPC still accessible, explicit departure only, knockout priority, ending idempotence');

// Three separate confirmation rounds, no repeat after declining, normal score on final yes.
for(const refusal of [1,2,3,0]){
 const g=fresh();const q=g.s;for(const a of q.audience)if(!a.genuine)a.state='soul';q.forced=q.total;q.score=q.total;
 g.step(.01);const clock=q.clock,score=q.score;
 for(let i=1;i<=3;i++){
  assert.equal(q.overlay.clearRound,i);assert.deepEqual(q.overlay.choices.map(c=>c.label),['要','不要']);
  if(refusal===i){assert.ok(g.choose('clearNo'));break}
  assert.ok(g.choose('clearYes'));
 }
 if(refusal){assert.equal(q.mode,'play');assert.equal(q.overlay,null);tick(g,.5);assert.ok(q.clock<clock);assert.equal(q.overlay,null);assert.equal(q.score,score);collectGenuine(g);assert.ok(g.interact());assert.ok(g.choose('happy'));assert.equal(q.ending,'happy')}
 else{assert.equal(q.mode,'end');assert.equal(q.ending,'time');assert.equal(q.score,score);assert.equal(q.clock,clock);assert.equal(g.choose('clearYes'),false)}
}
const panic=fresh();const target=panic.s.audience.find(a=>!a.genuine);
Object.assign(panic.s.player,{x:target.x,z:target.z+1.25,yaw:0,pitch:-.2,eye:1.81});
assert.ok(panic.attack());tick(panic,.26);assert.equal(panic.s.panic,true);const living=panic.s.audience.filter(a=>a.state!=='soul');
assert.ok(living.filter(a=>!a.genuine).every(a=>a.state==='flee'));const runners=living.filter(a=>!a.genuine),initial=runners.map(a=>[a.x,a.z]);tick(panic,2);
assert.ok(runners.filter((a,i)=>Math.hypot(a.x-initial[i][0],a.z-initial[i][1])>.3).length>=runners.length*.8);
assert.ok(panic.s.audience.filter(a=>a.genuine).every(a=>a.state!=='soul'));
const bounce=fresh();let chair=bounce.s.chairs[0];Object.assign(chair,{state:'fly',x:5.94,z:3.6,y:1,vx:3,vz:0,vy:0,wx:0,wz:0});bounce.step(.02);assert.equal(chair.vx,-3*CHAIR_BOUNCE);
Object.assign(chair,{x:5,z:3.6,y:.01,vx:0,vz:0,vy:-5});bounce.step(.02);assert.ok(Math.abs(chair.vy-(5+10.8*.02)*CHAIR_BOUNCE)<1e-9);
const staff=createGame({seed:17});staff.introDone();assert.equal(staff.s.staffNext,STAFF_FIRST);staff.step(.02,{x:0,y:0},STAFF_FIRST+.01);assert.equal(staff.s.overlay.kind,'场务');assert.ok(Math.abs(staff.s.staffNext-staff.s.elapsed-STAFF_INTERVAL)<1e-9);
const mascotTexts=new Set();
for(let seed=1;seed<=12;seed++){
 const g=fresh({seed});const n=g.s.npcs.find(n=>n.key==='mascot');
 Object.assign(g.s.player,{x:n.x,z:n.z+1,yaw:0,pitch:-.4,eye:1.81});
 assert.ok(g.interact());mascotTexts.add(g.s.overlay.lines.join(''));assert.ok(g.choose('close'));
}
assert.equal(mascotTexts.size,2);
for(const answer of ['mascotYes','mascotNo']){
 const g=fresh();const q=g.s,n=q.npcs.find(n=>n.key==='mascot');Object.assign(q.player,{x:n.x,z:n.z+1,yaw:0,pitch:-.4,eye:1.81});
 if(answer==='mascotYes'){assert.ok(g.attack());tick(g,.14)}else{assert.ok(g.interact());assert.ok(g.choose('mascotAttack'))}
 assert.equal(q.mascot.phase,'chase');
 // Move away; mascot must cover distance rather than score a remote hit.
 Object.assign(q.player,{x:n.x,z:n.z+2.6});const old=n.z;tick(g,.2);assert.ok(n.z>old+.35);assert.equal(q.mascot.hits,0);
 Object.assign(q.player,{x:n.x,z:n.z+1,vx:0,vz:0});
 for(let i=0;i<250&&!q.overlay;i++)g.step(.025);
 assert.equal(q.mascot.hits,3);assert.equal(q.overlay.lines[0],'你忍心吗？还忍心打吗？');
 assert.deepEqual(g.drain().filter(e=>e.type==='mascotHurt').map(e=>e.hits),[1,2,3]);assert.equal(q.hp,100);assert.equal(q.score,0);
 assert.ok(g.choose(answer));assert.equal(q.overlay.lines[0],answer==='mascotYes'?'你不好笑。':'你会成为喜剧之王。');assert.ok(g.choose('close'));assert.equal(q.mode,'play');assert.equal(q.mascot.phase,'idle');
}
const evade=fresh();let en=evade.s.npcs.find(n=>n.key==='mascot');Object.assign(evade.s.player,{x:en.x,z:en.z+1,yaw:0});evade.interact();evade.choose('mascotAttack');tick(evade,.31);assert.equal(evade.s.mascot.phase,'windup');tick(evade,.30);assert.ok(evade.dodge());tick(evade,.15);assert.equal(evade.s.mascot.hits,0);assert.ok(evade.drain().some(e=>e.type==='mascotMiss'));
console.log('PASS new clear confirmations, all-crowd panic, genuine survival, 60% restitution, 20% staff frequency, mascot random dialogue/chase/dodge/three hits and both answers');

// The new crowd stays dispersed even with a stationary player and after the player changes sides.
for(const seed of [2,13,41]){
 const g=fresh({seed}),q=g.s,target=q.audience.find(a=>!a.genuine);
 Object.assign(q.player,{x:target.x,z:target.z+1.25,yaw:0,pitch:-.2,eye:1.81});g.attack();tick(g,.3);
 for(let phase=0;phase<3;phase++){
  for(let sample=0;sample<4;sample++){
   tick(g,2.5);const runners=q.audience.filter(a=>!a.genuine&&a.state!=='soul');
   const sectors=new Set(runners.map(a=>Math.floor((a.x+6)/3)+':'+Math.floor((a.z+8)/4)));
   assert.ok(sectors.size>=8,'crowd must occupy multiple distinct room regions');
   assert.ok(runners.filter(a=>a.z< -5.5).length<runners.length*.6,'crowd must not pile against rear wall');
   assert.ok(runners.filter(a=>a.speed>.2).length>runners.length*.40,'crowd remains mobile');
   assert.ok(runners.every(a=>a.x>=-5.88&&a.x<=5.88&&a.z>=-7.83&&a.z<=7.28));
   for(let i=0;i<runners.length;i++)for(let j=i+1;j<runners.length;j++)assert.ok(Math.hypot(runners[i].x-runners[j].x,runners[i].z-runners[j].z)>=.559,'no audience overlap');
  }
  // Choose an unoccupied side, then pressure the opposite wing.
  const candidates=phase===0?[[-5,-6],[5,-6],[-4.5,-5]]:[[5,5.8],[-5,5.8],[0,6.9]];
  const [x,z]=candidates.sort((a,b)=>Math.min(...q.audience.filter(a=>a.state!=='soul').map(n=>Math.hypot(n.x-b[0],n.z-b[1])))-Math.min(...q.audience.filter(a=>a.state!=='soul').map(n=>Math.hypot(n.x-a[0],n.z-a[1]))))[0];
  Object.assign(q.player,{x,z,vx:0,vz:0});
 }
}
const frequency={A:0,B:0,C:0};
for(let seed=1;seed<=900;seed++){const g=createGame({seed}),truth=g.s.audience.filter(a=>a.genuine);assert.equal(new Set(truth.map(a=>a.reaction)).size,truth.length);frequency[truth[0].reaction]++}
for(const v of Object.values(frequency))assert.ok(v>260&&v<340,'equal-probability first assignment');
const hints=fresh();const hq=hints.s;assert.equal(hints.interactionHint(),null);
const ha=hq.audience.find(a=>a.genuine);Object.assign(hq.player,{x:ha.x,z:ha.z+1,yaw:0,pitch:-.3});
assert.equal(hints.interactionHint().message,'等等，他好像有话想说。');hq.panic=true;
for(const [reaction,message] of [['A','他怎么还坐在那里？'],['B','他好像在朝你挥手。'],['C','等等，他在鼓掌？']]){ha.reaction=reaction;assert.equal(hints.interactionHint().message,message)}
assert.ok(hints.interact());assert.equal(hints.interactionHint(),null);assert.ok(hints.choose('thank'));assert.notEqual(hints.interactionHint()?.id,ha.id);
Object.assign(hq.player,{x:0,z:7.1,yaw:0});assert.equal(hints.interactionHint(),null);
const mm=hq.npcs.find(n=>n.key==='mascot');Object.assign(hq.player,{x:mm.x,z:mm.z+1,yaw:0});assert.equal(hints.interactionHint().kind,'mascot');
assert.ok(hints.attack());assert.equal(hints.interactionHint(),null);
console.log('PASS multi-seed 30-second crowd dispersion, movement and collision bounds, equal unique sincere reactions, proximity/attack/dialogue hints');

// Staff cursor reverses each leg without changing speed or green zone sizes.
for (const [difficulty,rounds,width,duration] of [['easy',4,.40,1.65],['normal',3,.25,1.22],['hard',2,.15,1.22]]) {
 const g=fresh({difficulty}),q=g.s,n=q.npcs.find(n=>n.key==='staff');Object.assign(q.player,{x:n.x,z:n.z+1,yaw:0});assert.ok(g.interact());g.choose('staff');let a=q.arena;assert.equal(a.width,width);assert.equal(a.duration,duration);assert.equal(a.roundTrips,rounds);
 for(let i=0;i<rounds*2;i++){q.now=a.phaseAt+(i+.2)*duration;assert.ok(Math.abs(g.timing()-(i%2?.8:.2))<1e-9);g.step(.001);assert.equal(a.phase,'windup');}
 q.now=a.phaseAt+(2*rounds-.001)*duration;const hp=q.hp;g.step(.003);assert.equal(a.phase,'recover');assert.equal(q.hp,hp-(difficulty==='easy'?4:12));
 g.step(.02,{},.02);q.now=a.phaseAt+.66;g.step(.001);a=q.arena;
 q.now=a.phaseAt+((rounds*2-1)+(1-(a.zone+a.width/2)))*duration;assert.ok(a.weapon==='sign'?g.attack():g.dodge());assert.equal(a.hits,1);assert.equal(a.phase,'recover');
}
console.log('PASS staff 4/3/2 round trips, original green widths and speed, late return success, timeout damage only after final return');
const wrongZone=fresh({difficulty:'normal'}),station=wrongZone.s.npcs.find(n=>n.key==='staff');Object.assign(wrongZone.s.player,{x:station.x,z:station.z+1,yaw:0});wrongZone.interact();wrongZone.choose('staff');assert.equal(wrongZone.s.arena.phase,'windup');assert.equal(wrongZone.s.arena.weapon==='sign'?wrongZone.attack():wrongZone.dodge(),wrongZone.s.arena.weapon==='curtain');assert.equal(wrongZone.s.arena.phase,'recover');assert.equal(wrongZone.s.hp,88);
const noHits=duel();noHits.step(.05,{},20);assert.equal(noHits.s.arena.hits,0);assert.ok(noHits.s.overlay.peerTimeout);assert.ok(noHits.choose('return'));console.log('PASS deliberate off-zone input fails current attempt; 20s timeout without plea');
