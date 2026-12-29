// Deterministic poses / cinematic timeline shared by runtime and tests.
export const HAPPY_DURATION=12.5;
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const smoothstep=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
export const mix=(a,b,t)=>a+(b-a)*t;
export function audienceExpression(a,s,near){
 const elapsed=s.mode==='intro'?s.introElapsed??0:s.now;
 const blinkCycle=3.7+(a.id%5)*.31,blinkPhase=((elapsed+a.phase*1.7)%blinkCycle+blinkCycle)%blinkCycle;
 const blink=blinkPhase<.15?Math.sin(blinkPhase/.15*Math.PI):0;
 const sincerePose=s.panic&&a.genuine&&(a.reaction==='A'||a.reaction==='C'||a.reaction==='B'&&(a.speed??0)<.2);
 const shocked=!sincerePose&&((a.state==='flee'&&((a.speed??0)>.18||s.now-(a.standAt??s.now)<.8))||(a.flincAt!=null&&s.now-a.flincAt<.4));
 const laughing=a.genuine&&(a.found||near||sincerePose)&&!shocked;
 const laugh=laughing?.4+.6*Math.abs(Math.sin(elapsed*7+a.phase)):0;
 return {blink,shocked,laughing,laugh,deadpan:!laughing&&!shocked,gesture:sincerePose?a.reaction:null};
}
export function soulPose(a,now){
 let age=Math.max(0,now-a.soulStart),t=age*.83+a.phase,travel=smoothstep(.35,1.8,age),lift=smoothstep(.15,.85,age);
 return {visible:age>=.12,x:mix(a.x,Math.sin(t*.83)*5.35,travel),z:mix(a.z,Math.sin(t*.64+1.7)*7.05,travel),y:mix(1.38,2.83+.48*Math.sin(t*1.7),lift),yaw:t*.68,roll:.19*Math.sin(t*1.7),scale:(.73+.17*lift)*(1+.095*Math.sin(t*2.4)),flap:Math.sin(t*3.2),age}
}
export function happyTimeline(t){
 const gather=smoothstep(.1,2.7,t),spin=smoothstep(2.5,4.35,t),rise=smoothstep(4.2,11.2,t),pull=smoothstep(5.3,10.7,t);
 return {gather,spin,rise,pull,up:rise*9.4,angle:(Math.max(0,t-2.65)*.92)*spin,radius:1.23+.16*spin,hearts:smoothstep(3,4.4,t),text:t>=8.5&&t<11.9,receipt:t>=HAPPY_DURATION};
}

// Original release's camera and expanding helix of pink hearts, mapped to the rebuilt stage.
export function happyCameraPose(t,h){const pull=smoothstep(2.2,8,t),angle=.22+.28*pull,dist=6.7+3.1*pull;return {x:Math.sin(angle)*dist,y:4.2+h.up*.95,z:5.4-Math.cos(angle)*dist,targetY:1.62+h.up,fov:53+5*pull}}
export function happyHeartPose(t,i,h){const age=t-2.15-i*.13,cycle=((Math.max(0,age)*.38+i*.11)%1),theta=i*2.39996+h.angle*.4+cycle*.9,r=2+cycle*1.5;return {visible:age>=0,x:Math.sin(theta)*r,y:.75+(cycle-.3)*2.45+Math.sin(i)*.25,z:5.4+Math.cos(theta)*r,scale:.64+.32*Math.sin(Math.PI*cycle)}}

export const INTRO_DURATION=9.8;
export function introPhase(t){return t<1.9?'opening':t<4.65?'crow':t<5.9?'closeup':t<7.2?'peer':t<8.15?'reaction':t<INTRO_DURATION?'launch':'play'}
export function introCrow(t){return {progress:clamp((t-1.9)/2.75),visible:introPhase(t)==='crow'}}
export function introBigGuy(s){return [4,0].find(i=>!s.audience[i]?.genuine)??4}
export function dialogueSubject(s){
 const o=s.overlay;if(!o)return null;
 if(Number.isInteger(o.id)&&s.audience[o.id])return {key:'audience',id:o.id};
 const key={'同行':'peer','场务':'staff','奶蛙':'mascot'}[o.kind];return key?{key,arena:s.mode===key}:null
}

// Stand sweeps across the actual horizontal attack arc; shared deterministic pose for tests.
export function weaponPose(weapon,age){
 if(weapon!=='stand'){const t=clamp(age/.30),wind=t<.22?Math.sin(t/.22*Math.PI/2):0,sweep=t<.22||t>=1?0:t<.47?Math.sin((t-.22)/.25*Math.PI/2):Math.exp(-(t-.47)*7);return {x:.49+.11*wind-.43*sweep,y:-.48-.07*wind+.24*sweep,z:-.85+.12*wind-.30*sweep,rx:-.17*wind-.6*sweep,ry:0,rz:-.30-.40*wind+1.25*sweep,trail:0}}
 const key=[[0,.49,-.49,-.99,0,0,.36],[.13,.79,-.35,-1.04,-.15,-.42,-1.16],[.24,-.28,-.30,-1.17,-.10,.23,1.49],[.34,-.57,-.38,-1.04,.10,.42,1.51],[.56,.49,-.49,-.99,0,0,.36]];
 const t=clamp(age,0,.56);let i=0;while(i<key.length-2&&t>key[i+1][0])i++;const a=key[i],b=key[i+1],f=smoothstep(a[0],b[0],t),v=a.slice(1).map((n,j)=>mix(n,b[j+1],f));
 return {x:v[0],y:v[1],z:v[2],rx:v[3],ry:v[4],rz:v[5],trail:smoothstep(.13,.20,t)*(1-smoothstep(.26,.36,t))};
}
