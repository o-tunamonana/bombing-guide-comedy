// Dispersed, goal-driven comic crowd behavior. All distances are game-space units.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const near=(a,b,r)=>Math.abs(a.x-b.x)<r&&Math.abs(a.z-b.z)<r&&dist(a,b)<r;
const GOALS=[
 ...[-5.1,5.1].flatMap(x=>[-6.2,-3.5,-.5,2.5,5.5].map(z=>({x,z}))),
 ...[-3.4,-.9,1.5,3.65].flatMap(x=>[-6.45,5.7].map(z=>({x,z}))),
 ...[-2.3,0,2.3].map(x=>({x,z:3.45}))
];
export function disperseReactions(audience,rand){
 const choices=['A','B','C'];
 for(let i=choices.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]]}
 audience.filter(a=>a.genuine).forEach((a,i)=>a.reaction=choices[i]);
}
const big=new Set([0,4,8,11,15,19,23,26,30,34]);
const elderly=new Set([1,5,9,12,16,20,24,27,28,31]);
const pairs=new Map([[2,3],[3,2],[17,18],[18,17],[21,22],[22,21],[32,33],[33,32]]);
function temperament(a){return big.has(a.id)?'big':elderly.has(a.id)?'elder':pairs.has(a.id)?'pair':'panic'}
export function beginPanic(s,rand){
 if(s.panic)return;s.panic=true;
 for(const a of s.audience){
  if(a.state==='soul')continue;
  a.personality=temperament(a);a.goal=null;a.goalAt=0;a.restUntil=0;a.stuck=0;a.action=null;a.actionAt=0;a.actionUntil=0;
  if(a.genuine){
   a.fleeUntil=0;
   if(a.reaction==='A')continue;
   a.state='flee';a.standAt=s.now;a.speed=0;
   a.reactionAt=s.now+.35+rand()*.6;continue;
  }
  a.state='flee';a.standAt=s.now;a.speed=0;a.fleeUntil=Infinity;
  a.runAt=s.now+(a.personality==='big'?.28:a.personality==='elder'?.16:0)+rand()*.42;
  a.cruise=rand()*.23+(a.personality==='big'?2.48:a.personality==='elder'?1.56:a.personality==='pair'?2.15:2.58);
 }
}
function newGoal(a,s,rand){
 const p=s.player,others=s.audience.filter(b=>b!==a&&b.state!=='soul');
 let best=null,bestScore=-Infinity;
 for(let i=0;i<GOALS.length;i++){
  const q=GOALS[i],pd=dist(p,q),ad=dist(a,q);
  if(ad<1.3||pd<1.65)continue;
  // Saturating distance from player, so distant back wall does not win every time.
  let score=Math.min(pd,4.5)*.35-Math.abs(ad-5)*.12+rand()*1.05;
  for(const b of others){let bd=dist(b,q);if(bd<2.0)score-=(2-bd)*.66;if(b.goal===i)score-=1.35}
  if(a.goal===i)score-=3;
  if(a.personality==='pair'){const mate=s.audience[pairs.get(a.id)];if(mate&&!mate.genuine&&mate.state!=='soul'&&dist(a,p)>3.2&&dist(p,mate)>3.3){if(mate.goal!=null&&dist(GOALS[mate.goal],q)<3.1)score+=1.25;if(dist(a,mate)>2.5&&dist(mate,q)<3.3)score+=.7}}
  if(score>bestScore){bestScore=score;best=i}
 }
 a.goal=best??((a.id+Math.floor(s.now))%GOALS.length);a.goalAt=s.now+1.3+rand()*1.5;a.stuck=0;
}
const validBounds=(x,z)=>x>=-5.87&&x<=5.87&&z>=-7.82&&z<=7.27;
function comic(a,s,kind,duration){a.action=kind;a.actionAt=s.now;a.actionUntil=s.now+duration}
export function updateEscape(a,s,dt,rand,knockChair){
 const p=s.player,ox=a.x,oz=a.z,dp=dist(a,p);
 if(a.state==='soul')return;
 // The sincere crowd is distinct: calm seat, friendly wave, spontaneous applause.
 if(s.panic&&a.genuine){
  a.speed=0;a.yaw=heading(p,a);
  if(a.reaction==='A'){if(s.chairs[a.id].state!=='still'&&a.state==='sit'){a.state='flee';a.standAt=s.now}return}
  if(a.reaction==='C')return;
  if(a.reaction==='B'&&(dp<2.55||s.now>(a.reactionAt??0)+1.5))return;
 }
 if(a.state==='sit'){a.yaw=heading(p,a);a.speed=0;return}
 if(!s.panic&&a.fleeUntil<=s.now&&dp>=1.5){a.speed=0;a.yaw=heading(p,a);return}
 if((a.runAt??0)>s.now){a.speed=0;a.yaw=heading(p,a);return}
 if(a.actionUntil<=s.now)a.action=null;
 // A brief comic stumble/recovery, never permanent and never triggered repeatedly.
 if(a.action==='stumble'&&s.now<a.actionUntil){a.speed=0;return}
 if(s.panic&&!a.genuine&&s.now>=(a.comicNext??0)&&s.chairs.some(c=>c.state==='fly'&&c.y<.65&&Math.hypot(c.vx,c.vz)>1.5&&near(a,c,.63))){comic(a,s,'stumble',.52);a.comicNext=s.now+2.45;a.speed=0;return}
 if(a.restUntil>s.now&&dp>3){a.speed=0;a.yaw=heading(p,a);return}
 if(s.panic&&!a.genuine&&dp>3.9&&s.now>=(a.comicNext??0)&&rand()<dt*.19){a.restUntil=s.now+.50+rand()*.75;comic(a,s,a.personality==='elder'?'pant':'look',a.restUntil-s.now);a.comicNext=s.now+2.1;a.speed=0;return}
 const goal=a.goal==null?null:GOALS[a.goal];
 if(goal&&dist(a,goal)<.65&&dp>3&&s.now>=a.restUntil){
  a.restUntil=s.now+.28+rand()*.55;comic(a,s,a.personality==='elder'?'pant':'look',a.restUntil-s.now);
  newGoal(a,s,rand);a.speed=0;return;
 }
 if(!goal||dist(p,goal)<2.2||s.now>=a.goalAt||a.stuck>.42)newGoal(a,s,rand);
 const q=GOALS[a.goal],desired=heading(a,q),away=heading(p,a);
 const panic=Math.max(0,Math.min(1,(3.5-dp)/2.3));
 // Neighbor lists are local, so all 35 actors can run on mobile without a global search per sample.
 const others=s.audience.filter(b=>b!==a&&b.state!=='soul'&&near(a,b,2.25));
 const npcs=s.npcs.filter(n=>near(a,n,2));
 const seats=s.chairs.filter(c=>c.state==='still'&&c.id!==a.id&&near(a,c,1.75));
 const base=a.cruise??2.1,speed=base*(.78+.22*panic);
 const steer=a.moveHeading??desired;
 let best=null,value=-Infinity,chairBlock=null;
 for(const offset of [0,.44,-.44,.88,-.88,1.32,-1.32,1.82,-1.82,2.38,-2.38,Math.PI]){
  const h=desired+offset,dx=Math.sin(h),dz=Math.cos(h);
  const x=ox+dx*dt*speed,z=oz+dz*dt*speed,pt={x,z};
  if(!validBounds(x,z)||near(pt,p,.55)||others.some(b=>near(pt,b,.56))||npcs.some(n=>near(pt,n,.64)))continue;
  const ob=seats.find(c=>near(pt,c,.50));
  if(ob){if(!chairBlock&&Math.abs(offset)<1.35)chairBlock=ob;continue}
  const ahead={x:x+dx*.70,z:z+dz*.70};
  let score=Math.cos(h-desired)*1.7+Math.cos(h-away)*panic*3.2+Math.cos(h-steer)*.48;
  // Soft separation plus anticipatory avoidance. A wall direction is penalized even before contact.
  if(!validBounds(ahead.x,ahead.z))score-=2.1;
  for(const b of others){const d=dist(ahead,b);if(d<1.25)score-=(1.25-d)*1.5}
  for(const c of seats){const d=dist(ahead,c);if(d<.75)score-=(.75-d)*1.5}
  for(const n of npcs){const d=dist(ahead,n);if(d<1)score-=(1-d)*2}
  if(score>value){value=score;best={x,z,h}}
 }
 if(best){
  const sharp=Math.abs(wrap(best.h-steer));
  if(sharp>1.55&&a.speed>.7&&s.now>=(a.comicNext??0)){
   comic(a,s,'brake',.30);a.comicNext=s.now+1.6+rand()*2;
  }
  a.x=best.x;a.z=best.z;a.moveHeading=best.h;a.stuck=0;
  a.speed=dist(a,{x:ox,z:oz})/Math.max(dt,.001);a.yaw=heading(a,{x:ox,z:oz});
  if(s.panic&&s.now>=(a.comicNext??0)&&a.speed>1&&rand()<dt*.14){
   comic(a,s,a.personality==='elder'?'look':'flail',.42+rand()*.28);a.comicNext=s.now+2.3;
  }
 }else{
  a.speed=0;a.stuck=(a.stuck??0)+dt;
  if(chairBlock&&s.panic&&!a.genuine&&(a.stuck>.16||a.personality==='big')&&s.now>=(a.chairAt??0)){
   knockChair(chairBlock,a,.52);a.chairAt=s.now+.8;
   if(s.now>=(a.comicNext??0)&&rand()<.28){comic(a,s,'stumble',.48);a.comicNext=s.now+2}
  }else if(a.stuck>.30&&s.now>=(a.comicNext??0)){
   comic(a,s,'brake',.26);a.comicNext=s.now+1.4;
  }
 }
}
