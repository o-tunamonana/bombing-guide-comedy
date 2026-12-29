import {beginPanic,updateEscape,disperseReactions} from './crowd.mjs';
export const DURATION=150, PEER_DURATION=20, PEER_PLEA_HITS=30;
export const STAFF_ROUND_TRIPS={easy:4,normal:3,hard:2};
export const CHAIR_BOUNCE=.60, STAFF_FIRST=26/1.2, STAFF_INTERVAL=32/1.2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,s)=>a+(b-a)*s;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=(v)=>Math.atan2(Math.sin(v),Math.cos(v));
const yawTo=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
const collide=(x,z,p,r)=>Math.hypot(x-p.x,z-p.z)<r;
export function createGame({seed=Date.now(),weapon='mic',difficulty='easy'}={}){
 let randomState=seed>>>0;const rand=()=>((randomState=(Math.imul(randomState,1664525)+1013904223)>>>0)/4294967296);
 const s={mode:'intro',clock:DURATION,elapsed:0,now:0,weapon,difficulty,hp:100,score:0,forced:0,found:0,staffWins:0,peerHitsTotal:0,peerDone:false,player:{x:0,z:7.1,yaw:0,pitch:-.13,vx:0,vz:0,eye:2.24},audience:[],chairs:[],npcs:[{key:'peer',x:-4.05,z:-7.05,yaw:0},{key:'staff',x:0,z:-7.35,yaw:0},{key:'mascot',x:4.05,z:-6.85,yaw:0}],events:[],overlay:null,attack:null,cooldown:0,dodgeUntil:-1,dodgeReadyAt:0,dodgeVector:null,hitstop:0,projectiles:[],arena:null,returnPlayer:null,staffNext:STAFF_FIRST,panic:false,clearAsked:false,mascot:{phase:"idle",hits:0,at:0},paused:false,ending:null,openAt:0};
 const emit=(type,data={})=>s.events.push({type,...data});
 const candidates=Array.from({length:35},(_,i)=>i);for(let i=candidates.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]]}s.genuineCount=2+(rand()>.5?1:0);
 const truth=new Set(candidates.slice(0,s.genuineCount));
 for(let r=0;r<5;r++)for(let c=0;c<7;c++){let i=r*7+c,x=(c-3)*1.12,z=1.86-r*1.48;s.audience.push({id:i,r,c,x,z,homeX:x,homeZ:z,genuine:truth.has(i),found:false,state:'sit',yaw:0,hitAt:0,fleeUntil:0,phase:rand()*Math.PI*2});s.chairs.push({id:i,x,z,homeX:x,homeZ:z,state:'still',vx:0,vz:0,age:0,dir:1,y:0,vy:0,rx:0,rz:0,wx:0,wz:0,bounces:0})}
 disperseReactions(s.audience,rand);
 s.total=s.audience.filter(a=>!a.genuine).length;s.maxScore=s.total+25;
 function setOpen(kind,lines,choices,extra={}){if(s.overlay)return;s.attack=null;s.dodgeUntil=-1;s.dodgeVector=null;s.player.vx=0;s.player.vz=0;s.overlay={kind,lines,choices,...extra};emit('dialog',{kind})}
 function introDone(){if(s.mode==='intro'){s.mode='play';s.openAt=s.now;emit('start')}}
 function aim(dx,dy){if(s.paused||s.overlay)return;const p=s.player;p.yaw=angle(p.yaw+dx);p.pitch=clamp(p.pitch+dy,-.78,.65)}
 function targetInfo(a,p=s.player){let dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz),yawErr=Math.abs(angle(yawTo(p,a)-p.yaw)),h=a.state==='sit'?1.38:1.66,pe=Math.atan2(h-p.eye,d);return {d,yawErr,pitchErr:Math.abs(pe-p.pitch)}}
 function nearby(){if(s.mode!=='play'||mascotActive())return null;const p=s.player;let a=s.audience.filter(a=>a.state!=='soul'&&a.genuine&&!a.found).map(a=>({a,...targetInfo(a)})).filter(o=>o.d<2.1&&o.yawErr<1.05).sort((a,b)=>a.d-b.d)[0];if(a)return {kind:'genuine',id:a.a.id};let n=s.npcs.filter(n=>dist(p,n)<1.95&&Math.abs(angle(yawTo(p,n)-p.yaw))<1.15).sort((a,b)=>dist(p,a)-dist(p,b))[0];if(n&&!(n.key==='mascot'&&mascotActive()))return{kind:n.key};if(s.found===s.genuineCount)return{kind:'ending'};return null}
 function interactionHint(){if(s.paused||s.overlay||s.attack||s.now<s.dodgeUntil)return null;const n=nearby();if(!n)return null;const message=n.kind==='genuine'?(!s.panic?'等等，他好像有话想说。':({'A':s.audience[n.id].state==='sit'?'他怎么还坐在那里？':'他好像一点也不慌。','B':'他好像在朝你挥手。','C':'等等，他在鼓掌？'}[s.audience[n.id].reaction]||'等等，他好像有话想说。')):({peer:'不是说好了一定会炸吗？',staff:'场务有意见。',mascot:'奶蛙想和你聊聊。',ending:'有人想和你一起离开。'}[n.kind]);return {...n,message,label:n.kind==='ending'?'离开':'和他聊聊'}}
 function interact(){if(s.paused||s.overlay||s.mode!=='play')return false;let n=nearby();if(!n)return false;if(n.kind==='genuine'){const a=s.audience[n.id];setOpen('真心笑的观众',[['其实我刚才笑了。','那个 Callback 我听懂了。你继续讲啊。'],['我笑了，声音比较小。','别因为他们没笑就改稿啊。'],['你刚才那个 Punchline 我喜欢。','下次还讲吧。']][a.id%3],[{id:'thank',label:'谢谢你！'}],{id:a.id});return true}
 if(n.kind==='ending'){const a=s.audience.filter(a=>a.found).sort((a,b)=>dist(s.player,a)-dist(s.player,b))[0];setOpen('真心笑的观众',['还有人真的喜欢你的段子。','要跟我们一起离开这里吗？'],[{id:'happy',label:'走吧！'},{id:'stay',label:'再待一会儿'}],a?{id:a.id}:{});return true}
 if(n.kind==='mascot'){if(s.mascot.phase==='chase'||s.mascot.phase==='windup'||s.mascot.phase==='lastHit')return false;setOpen('奶蛙',rand()<.5?['……','（继续吃东西）']:['（萌萌地看着你）'],[{id:'mascotAttack',label:'打他'},{id:'close',label:'好吧'}]);return true}
 if(n.kind==='peer'){setOpen('同行',['这个稿子还得练练。'],[{id:'peer',label:'你不是说这个 Callback 一定会炸吗？'},{id:'close',label:'算了'}]);return true}
 if(n.kind==='staff'){setOpen('场务',[[ '不好意思，我们这里不允许练武术。','老师，互动环节已经结束了。','我们这里是开放麦，不是开放式格斗。','老师，您的五分钟已经到了。','请不要擅自离开演员席。','请不要擅自调整观众席。','您这个属于肢体表演，得另外报名。','老师，我们没有买这个保险。'][s.staffTalks=(s.staffTalks??-1)+1 & 7]],[{id:'staff',label:'老师，我们来交流一下。'},{id:'close',label:'知道了'}]);return true}
 return false}
 function choose(id){if(!s.overlay)return false;const o=s.overlay;if(!o.choices.some(c=>c.id===id))return false;if(id==='happy'&&(s.mode!=='play'||s.found!==s.genuineCount||s.hp<=0||s.clock<=0))return false;s.overlay=null;if(id==='thank'){const a=s.audience[o.id];if(a&&!a.found){a.found=true;s.found++;emit('genuine',{found:s.found})}}
 else if(id==='clearYes'){if(o.clearRound===3)end('time');else clearPrompt(o.clearRound+1)}
 else if(id==='mascotAttack')startMascot();
 else if(id==='mascotYes'||id==='mascotNo'){s.mascot.phase='idle';setOpen('奶蛙',[id==='mascotYes'?'你不好笑。':'你会成为喜剧之王。'],[{id:'close',label:'好吧'}]);}
 else if(id==='happy')finishEnding('happy');else if(id==='peer'||id==='staff')enterArena(id);else if(id==='return')leaveArena();else if(id==='peerContinue'){const a=s.arena;if(a){Object.assign(a.enemy,a.beforePlea);a.enemy.speed=0;a.phase='chase';a.stunUntil=s.now+.15;delete a.beforePlea;}}return true}
 function clearPrompt(round=1){const lines=['你已经胜利了，你要结束游戏吗？','你确定吗？说不定有人真的爱你。','你确定吗？也许真的有人很为你感到骄傲，不回去看看他们吗？'];setOpen('演出结束？',[lines[round-1]],[{id:'clearYes',label:'要'},{id:'clearNo',label:'不要'}],{clearRound:round})}
 function maybeClear(){if(!s.clearAsked&&!mascotActive()&&s.audience.every(a=>a.genuine||a.state==='soul')){s.clearAsked=true;clearPrompt()}}
 function panicCrowd(){beginPanic(s,rand)}
 const mascotActive=()=>['chase','windup','lastHit'].includes(s.mascot.phase);
 function startMascot(){if(mascotActive())return false;s.mascot={phase:'chase',hits:0,at:s.now+.30};emit('mascotChase');return true}
 function mascotTarget(){const n=s.npcs.find(n=>n.key==='mascot'),p=s.player,d=dist(n,p),yaw=Math.abs(angle(yawTo(p,n)-p.yaw)),pitch=Math.abs(Math.atan2(1.0-p.eye,d)-p.pitch);return d<(s.weapon==='mic'?1.95:3.05)&&yaw<(s.weapon==='mic'?.47:1.16)&&pitch<.8?n:null}
 function updateMascot(n,dt){const m=s.mascot,p=s.player,d=dist(n,p);n.speed=0;n.yaw=yawTo(n,p);
 if(m.phase==='lastHit'){if(s.now>=m.at){m.phase='question';setOpen('奶蛙',['你忍心吗？还忍心打吗？'],[{id:'mascotYes',label:'忍心'},{id:'mascotNo',label:'不忍心'}]);}return}
 if(m.phase==='windup'){if(s.now<m.at)return;if(d<1.85&&s.now>=s.dodgeUntil){m.hits++;emit('mascotHurt',{hits:m.hits});if(m.hits===3){m.phase='lastHit';m.at=s.now+.55;return}}else emit('mascotMiss');m.phase='chase';m.at=s.now+.62;return}
 if(d<1.28){if(s.now>=m.at){m.phase='windup';m.at=s.now+.42;emit('mascotSwing',{duration:.42})}return}
 const heading=Math.atan2(p.x-n.x,p.z-n.z),speed=4.55;
 for(const turn of [0,.55,-.55,1.1,-1.1,1.7,-1.7,2.2,-2.2]){const x=clamp(n.x+Math.sin(heading+turn)*dt*speed,-5.95,5.95),z=clamp(n.z+Math.cos(heading+turn)*dt*speed,-7.9,7.6);if(dist({x,z},p)<.84||s.npcs.some(b=>b!==n&&collide(x,z,b,.67))||s.audience.some(a=>a.state!=='soul'&&collide(x,z,a,.52)))continue;for(const c of s.chairs)if(c.state==='still'&&collide(x,z,c,.55))knockChair(c,n,.65);n.speed=dist({x,z},n)/Math.max(dt,.001);n.x=x;n.z=z;break}
 }
 function knockChair(c,from,force=1){if(c.state!=='still')return;c.state='fly';c.age=0;let dx=c.x-from.x,dz=c.z-from.z,d=Math.hypot(dx,dz)||1;if(d<.05){dx=.6;dz=-.8;d=1}c.vx=dx/d*(3.55+rand()*1.2)*force;c.vz=dz/d*(3.55+rand()*1.2)*force;c.vy=3.3+rand()*1.7;c.y=0;c.wx=(rand()-.5)*11;c.wz=(dx>=0?1:-1)*(4+rand()*5);c.bounces=0;const a=s.audience[c.id];if(a.state==='sit'){a.state='flee';a.fleeUntil=s.now+4.0;a.standAt=s.now;a.yaw=yawTo(from,a);a.speed=0}emit('chair',{id:c.id,x:c.x,z:c.z})}
 function blocked(x,z,moving=false){let p=s.player;if(s.mode==='play'){if(x< -6.22||x>6.22||z< -8.18||z>7.94)return true;
 for(const c of s.chairs){if(c.state==='still'&&Math.abs(x-c.x)<.55&&Math.abs(z-c.z)<.49){if(moving)knockChair(c,p,s.now<s.dodgeUntil?1.35:1);else return true}}
 for(const a of s.audience){if(a.state!=='soul'&&collide(x,z,a,.51)){if(a.state==='sit'&&moving){knockChair(s.chairs[a.id],p);return true}return true}}
 for(const n of s.npcs)if(collide(x,z,n,.60))return true;
 }else if(s.mode==='peer'||s.mode==='staff'){if(Math.abs(x)>4.7||Math.abs(z)>5.7)return true;if(s.arena&&dist({x,z},s.arena.enemy)<.8)return true}return false}
 function move(dt,input){const p=s.player, m=clamp(Math.hypot(input.x||0,input.y||0),0,1), f=(input.y||0),st=(input.x||0),mag=Math.max(1,Math.hypot(f,st)),speed=(s.now<s.dodgeUntil?6.5:3.55);let tx=(-Math.sin(p.yaw)*f+Math.cos(p.yaw)*st)/mag*speed,tz=(-Math.cos(p.yaw)*f-Math.sin(p.yaw)*st)/mag*speed;
 if(s.now<s.dodgeUntil&&s.dodgeVector){tx=s.dodgeVector.x*speed;tz=s.dodgeVector.z*speed}
 p.vx=lerp(p.vx,tx,1-Math.exp(-dt*13));p.vz=lerp(p.vz,tz,1-Math.exp(-dt*13));
 let dx=p.vx*dt,dz=p.vz*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));for(let i=0;i<n;i++){let x=p.x+dx/n,z=p.z+dz/n;if(!blocked(x,p.z,m>.55||s.now<s.dodgeUntil))p.x=x;else p.vx*=.25;if(!blocked(p.x,z,m>.55||s.now<s.dodgeUntil))p.z=z;else p.vz*=.25}
 p.eye=lerp(p.eye,(s.mode==='play'&&p.z>4.17?2.24:1.81)-(s.now<s.dodgeUntil?.19:0),1-Math.exp(-dt*11));
 }
 function eligible(){const p=s.player,r=s.weapon==='mic'?1.95:3.05,cone=s.weapon==='mic'?.47:1.16;return s.audience.filter(a=>a.state!=='soul').map(a=>({a,...targetInfo(a)})).filter(o=>o.d<r&&o.yawErr<cone&&o.pitchErr<.66).sort((a,b)=>(a.d+a.yawErr*.65)-(b.d+b.yawErr*.65))}
 function hit(a){if(a.state==='soul'||a.genuine)return false;a.state='soul';a.hitAt=s.now;a.soulStart=s.now;s.forced++;s.score++;s.hitstop=s.weapon==='mic'?.085:.12;emit('hit',{id:a.id,x:a.x,z:a.z,y:a.standAt!=null?1.65:1.36});return true}
 function swapWeapon(){if(s.mode!=='play'||s.paused||s.overlay||s.attack||s.cooldown>0)return false;s.weapon=s.weapon==='mic'?'stand':'mic';emit('swap',{weapon:s.weapon});return true}
 function attack(){if(s.paused||s.overlay||!['play','staff','peer'].includes(s.mode))return false;if(s.mode==='peer')return throwPaper();if(s.mode==='staff')return counter('attack');if(s.cooldown>0||s.attack)return false;s.attack={time:s.weapon==='mic'?.115:.24};s.cooldown=s.weapon==='mic'?.28:.60;emit('swing',{weapon:s.weapon});return true}
 function resolveAttack(){if(s.mode!=='play')return;let near=nearby();if(near?.kind==='peer'){interact();return}let targets=eligible();const mascot=mascotTarget();if(mascot&&(!targets.length||dist(mascot,s.player)<targets[0].d)){if(!startMascot())emit('protectedMascot');return}if(s.weapon==='mic'&&targets.length){const first=targets[0];targets=[first,...(first.a.genuine?[]:targets.slice(1).filter(o=>Math.hypot(o.a.x-first.a.x,o.a.z-first.a.z)<=1.20).slice(0,1))]}if(!targets.length){emit('miss');return}let count=0;for(let {a} of targets){if(a.genuine){a.flincAt=s.now;continue}if(hit(a))count++}if(!count)emit('protected');else{emit('hitBatch',{count,points:count,weapon:s.weapon});panicCrowd();maybeClear()}}
 function dodge(){if(s.paused||s.overlay||!['play','staff','peer'].includes(s.mode)||s.now<s.dodgeReadyAt)return false;s.dodgeUntil=s.now+.29;s.dodgeReadyAt=s.now+.75;let p=s.player,d=Math.hypot(p.vx,p.vz);s.dodgeVector=d>.4?{x:p.vx/d,z:p.vz/d}:{x:Math.sin(p.yaw),z:Math.cos(p.yaw)};emit('dodge');if(s.mode==='staff')counter('dodge');return true}
 function enterArena(kind){s.returnPlayer={...s.player};s.mode=kind;s.attack=null;s.projectiles=[];s.dodgeUntil=-1;s.dodgeReadyAt=s.now;s.dodgeVector=null;s.player={x:0,z:4.3,yaw:0,pitch:-.05,vx:0,vz:0,eye:1.81};s.arena={enemy:{x:0,z:-1.4,yaw:Math.PI},hits:0,required:3,phase:kind==='staff'?'ready':'chase',phaseAt:s.now,weapon:'sign',zone:.25,width:.38,stunUntil:0,elapsed:0,pleaShown:false};if(kind==='staff')startTiming();emit('arena',{kind})}
 function leaveArena(){s.mode='play';s.dodgeUntil=-1;s.dodgeReadyAt=s.now;s.dodgeVector=null;s.player={...s.returnPlayer,vx:0,vz:0};s.arena=null;s.projectiles=[];s.cooldown=0;s.attack=null;s.staffNext=s.elapsed+STAFF_INTERVAL;emit('return')}
 function startTiming(){const a=s.arena;a.weapon=rand()<.5?'sign':'curtain';a.width=s.difficulty==='easy'?.40:s.difficulty==='normal'?.25:.15;a.zone=.02+rand()*(.96-a.width);a.phase='windup';a.phaseAt=s.now;a.duration=s.difficulty==='easy'?1.65:1.22;a.roundTrips=STAFF_ROUND_TRIPS[s.difficulty]||4;emit('windup',{weapon:a.weapon,duration:a.duration*a.roundTrips*2})}
 function timing(){const a=s.arena;if(!a||a.phase!=='windup')return 0;const leg=clamp((s.now-a.phaseAt)/a.duration,0,a.roundTrips*2);return 1-Math.abs(leg%2-1)}
 function failTiming(){const a=s.arena;a.phase='recover';a.phaseAt=s.now;s.hp=Math.max(0,s.hp-(s.difficulty==='easy'?4:12));emit('hurt',{weapon:a.weapon})}
 function counter(type){const a=s.arena;if(!a||a.phase!=='windup')return false;const p=timing(),right=a.weapon==='sign'?type==='attack':type==='dodge';if(!right){emit('wrong',{weapon:a.weapon});return false}if(p<a.zone||p>a.zone+a.width){emit(p<a.zone?'early':'late');failTiming();return false}a.hits++;a.phase='recover';a.phaseAt=s.now;s.hitstop=.075;emit('counter',{hits:a.hits});if(a.hits>=a.required){s.staffWins++;s.score+=15;a.phase='won';a.finishAt=s.now+.65}return true}
 // One independent, ballistic paper per tap or hold repeat. Direction is
 // fixed when thrown, never adjusted toward the moving target.
 const GRAVITY=4.6,PAPER_SPEED=21;
 function throwSpec(){const p=s.player,yaw=p.yaw,pitch=p.pitch,v=PAPER_SPEED;return{x:p.x-Math.sin(yaw)*.27,z:p.z-Math.cos(yaw)*.27,y:p.eye-.12,dx:-Math.sin(yaw)*Math.cos(pitch)*v,dz:-Math.cos(yaw)*Math.cos(pitch)*v,vy:Math.sin(pitch)*v,age:0}}
 function paperAt(b,t){return{x:b.x+b.dx*t,z:b.z+b.dz*t,y:b.y+b.vy*t-.5*GRAVITY*t*t}}
 function paperOut(b){return b.y<.05||Math.abs(b.x)>5.1||Math.abs(b.z)>6.15||b.age>3}
 // Swept collision relative to the enemy's movement: fast shots cannot
 // tunnel through a target, and papers that miss never award a hit.
 function paperContact(b,next,ex,ez,e){const x=b.x-ex,z=b.z-ez,dx=next.x-b.x-(e.x-ex),dz=next.z-b.z-(e.z-ez),t=clamp(-(x*dx+z*dz)/(dx*dx+dz*dz||1),0,1),y=lerp(b.y,next.y,t);return Math.hypot(x+dx*t,z+dz*t)<.58&&y>.32&&y<2.02?y:null}
 function peerCanThrow(){const a=s.arena;return s.mode==='peer'&&a?.phase==='chase'&&!s.overlay&&!s.paused&&a.elapsed<PEER_DURATION}
 function throwPaper(){if(!peerCanThrow())return false;s.projectiles.push(throwSpec());emit('throw');return true}
 function paperPreview(){if(!peerCanThrow())return null;const b=throwSpec(),e=s.arena.enemy,points=[];let last=b,valid=false;for(let i=1;i<=24;i++){const next=paperAt(b,i*.07);if(paperContact(last,next,e.x,e.z,e)!==null)valid=true;if(paperOut(next))break;points.push(next);last=next}return{power:1,points,valid}}
 function peerPlea(){const a=s.arena,p=s.player,e=a.enemy;a.pleaShown=true;a.phase='plea';a.beforePlea={...e};s.projectiles=[];e.x=clamp(p.x-Math.sin(p.yaw)*1.35,-4.7,4.7);e.z=clamp(p.z-Math.cos(p.yaw)*1.35,-5.7,5.7);e.yaw=yawTo(e,p);e.speed=0;setOpen('同行',['我帮你改稿，你别搞我了行吗？'],[{id:'return',label:'放过你了'},{id:'peerContinue',label:'你改的啥！不行！'}],{peerPlea:true})}
 function peerTimeout(){const a=s.arena;a.elapsed=PEER_DURATION;a.phase='finished';s.projectiles=[];setOpen('欢乐时光',['欢乐的时光总是短暂的。但你一会还能来欢乐时光'],[{id:'return',label:'返回观众席'}],{peerTimeout:true})}
 function exitPeer(){if(s.mode!=='peer'||s.paused||s.overlay)return false;leaveArena();return true}
 function updateArena(dt){let a=s.arena;if(!a)return;const e=a.enemy,p=s.player;if(a.phase==='won'){if(s.now>=a.finishAt)setOpen('场务',['行行行，你好笑！你最好笑！'],[{id:'return',label:'回到观众席'}]);return}if(s.mode==='peer'){
 let ox=e.x,oz=e.z;if(s.now>a.stunUntil){let dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz)||1,side=Math.sin(s.now*2.2)*1.35,ex=dx/d*2.15+dz/d*side,ez=dz/d*2.15-dx/d*side;
 if(Math.abs(e.x)>3.7&&Math.sign(ex)===Math.sign(e.x))ex=-Math.sign(e.x)*.8;if(Math.abs(e.z)>4.75&&Math.sign(ez)===Math.sign(e.z))ez=-Math.sign(e.z)*1.05;let nx=clamp(e.x+ex*dt,-4.1,4.1),nz=clamp(e.z+ez*dt,-5.1,5.1);if(dist({x:nx,z:nz},p)>.83){e.x=nx;e.z=nz}e.yaw=Math.atan2(ox-e.x,oz-e.z)}
 e.speed=Math.hypot(e.x-ox,e.z-oz)/Math.max(dt,.001);
 const remaining=[];for(const b of s.projectiles){const next=paperAt(b,dt),contact=paperContact(b,next,ox,oz,e);b.age+=dt;Object.assign(b,next);b.vy-=GRAVITY*dt;if(contact!==null){a.hits++;s.peerHitsTotal++;a.stunUntil=s.now+.20;emit('paperHit',{hits:a.hits,x:e.x,z:e.z,y:contact});if(a.hits>=3&&!s.peerDone){s.peerDone=true;s.score+=10}if(a.hits===PEER_PLEA_HITS&&!a.pleaShown){peerPlea();return}}else if(paperOut(b)){emit('miss')}else remaining.push(b)}
 s.projectiles=remaining;
 }else{e.yaw=yawTo(e,p);if(a.phase==='windup'&&s.now-a.phaseAt>=a.duration*a.roundTrips*2)failTiming();else if(a.phase==='recover'&&s.now-a.phaseAt>.65)startTiming()}
 }
 function updateCrowd(dt){const p=s.player;for(const c of s.chairs){if(c.state!=='fly')continue;c.age+=dt;c.x+=c.vx*dt;c.z+=c.vz*dt;c.y+=c.vy*dt;c.vy-=10.8*dt;c.rx+=c.wx*dt;c.rz+=c.wz*dt;
 if(Math.abs(c.x)>5.95){c.x=clamp(c.x,-5.95,5.95);c.vx*=-CHAIR_BOUNCE}if(c.z<-7.75||c.z>3.8){c.z=clamp(c.z,-7.75,3.8);c.vz*=-CHAIR_BOUNCE}
 if(c.y<0){c.y=0;if(c.vy<-1.3&&c.bounces<5){c.vy=-c.vy*CHAIR_BOUNCE;c.bounces++;c.vx*=.78;c.vz*=.78;c.wx*=.55;c.wz*=.55;emit('chairLand',{id:c.id,x:c.x,z:c.z})}else{c.state='rest';c.vy=0;c.rx=Math.PI/2;c.rz=0}}
 // One neighbouring chair can be sent tumbling by a fast airborne chair.
 if(c.state==='fly'&&c.y<.6&&Math.hypot(c.vx,c.vz)>2.1){let other=s.chairs.find(o=>o!==c&&o.state==='still'&&dist(o,c)<.58);if(other){knockChair(other,{x:c.x-c.vx*.12,z:c.z-c.vz*.12},CHAIR_BOUNCE);c.vx*=-CHAIR_BOUNCE;c.vz*=-CHAIR_BOUNCE}}
 if(c.age>5){c.state='rest';c.y=0;c.rx=Math.PI/2;c.rz=0}}
 for(const a of s.audience)updateEscape(a,s,dt,rand,knockChair);
 for(let i=0;i<s.npcs.length;i++){let a=s.npcs[i];if(a.key==='mascot'&&mascotActive()){updateMascot(a,dt);continue}let ox=a.x,oz=a.z,nx=(i-1)*4.05+.75*Math.sin(s.now*.8+i),nz=-7.0+.55*Math.cos(s.now*.65+i);if(!collide(nx,nz,p,.75)){a.x=lerp(a.x,nx,1-Math.exp(-dt*.9));a.z=lerp(a.z,nz,1-Math.exp(-dt*.9))}a.speed=Math.hypot(a.x-ox,a.z-oz)/Math.max(dt,.001);a.yaw=a.speed>.15?yawTo({x:ox,z:oz},a):yawTo(a,p)}
 }
 function end(reason){if(reason!=='happy')finishEnding(reason)}
 function finishEnding(reason){if(s.mode==='end'||s.mode==='happy')return;s.ending=reason;s.mode=reason==='happy'?'happy':'end';s.overlay=null;s.attack=null;s.projectiles=[];emit('end',{reason})}
 function step(dt,input={x:0,y:0},elapsedDt=dt){dt=clamp(dt,0,.1);if(s.mode==='intro'||s.mode==='end'||s.mode==='happy'||s.paused||s.overlay)return;s.now+=dt;s.clock=Math.max(0,s.clock-Math.max(0,elapsedDt));s.elapsed+=Math.max(0,elapsedDt);if(s.hp<=0){end('knockout');return}if(s.clock<=0){end('time');return}if(s.mode==='peer'&&s.arena){s.arena.elapsed=Math.min(PEER_DURATION,s.arena.elapsed+Math.max(0,elapsedDt));if(s.arena.elapsed>=PEER_DURATION-1e-9){peerTimeout();return}}if(s.hitstop>0){s.hitstop-=dt;return}s.cooldown=Math.max(0,s.cooldown-dt);move(dt,input);
 if(s.attack){s.attack.time-=dt;if(s.attack.time<=0){s.attack=null;resolveAttack()}}
 if(s.overlay)return;
 if(s.mode==='play'){updateCrowd(dt);if(s.overlay)return;maybeClear();if(s.overlay)return;if(!mascotActive()&&s.elapsed>=s.staffNext){s.staffNext=Infinity;setOpen('场务',['老师，互动环节已经结束了。','我们这里是开放麦，不是开放式格斗。'],[{id:'staff',label:'怼！'},{id:'close',label:'继续找观众'}]);s.staffNext=s.elapsed+STAFF_INTERVAL}}
 else updateArena(dt);
 }
 function togglePause(){if(s.overlay)return false;if(s.mode==='play'||s.mode==='peer'||s.mode==='staff'){s.paused=!s.paused;return s.paused}return false}
 return {s,step,introDone,aim,attack,swapWeapon,dodge,interact,choose,exitPeer,paperPreview,timing,nearby,interactionHint,eligible,togglePause,end,drain:()=>s.events.splice(0),resetVelocity(){s.player.vx=0;s.player.vz=0}}
}
