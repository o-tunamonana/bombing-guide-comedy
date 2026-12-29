import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createActor} from './actor-runtime.mjs';
import {audienceExpression,soulPose,happyTimeline,happyCameraPose,happyHeartPose,introPhase,introCrow,introBigGuy,dialogueSubject,smoothstep,mix,weaponPose} from './performance.mjs';
import {DialogueCamera} from './dialogue-camera.mjs';
import {assetURL} from './asset-url.mjs';
const mat=(c)=>new T.MeshStandardMaterial({color:c,roughness:.88});
const smooth=(a,b,t)=>a+(b-a)*t;
// The sleeve must rotate about the shoulder, not its own centre. Find a
// point actually inside the sleeve/torso overlap along their centre line.
function shoulderAnchor(sleeve,torso,pivot){
 if(!sleeve||!torso)return null;
 sleeve.updateWorldMatrix(true,false);torso.updateWorldMatrix(true,false);
 const a=new T.Box3().setFromObject(torso).getCenter(new T.Vector3()),b=new T.Box3().setFromObject(sleeve).getCenter(new T.Vector3()),dir=b.clone().sub(a).normalize(),ray=new T.Raycaster();
 const span=mesh=>{
  ray.set(a.clone().addScaledVector(dir,-2),dir);const lo=ray.intersectObject(mesh,false)[0];
  ray.set(a.clone().addScaledVector(dir,2),dir.clone().negate());const hi=ray.intersectObject(mesh,false)[0];
  return lo&&hi?[lo.point.clone().sub(a).dot(dir),hi.point.clone().sub(a).dot(dir)]:null;
 };
 const t=span(torso),sl=span(sleeve);if(t&&sl){const lo=Math.max(t[0],sl[0]),hi=Math.min(t[1],sl[1]);if(hi>lo)return pivot.worldToLocal(a.clone().addScaledVector(dir,(lo+hi)/2))}
 return pivot.worldToLocal(b.lerp(a,.38));
}
export class Graphic {
 constructor(host){this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.14;this.host=host;host.append(this.renderer.domElement);this.canvas=this.renderer.domElement;this.scene=new T.Scene();this.scene.background=new T.Color('#b9dbea');this.cam=new T.PerspectiveCamera(74,1,.06,90);this.scene.add(this.cam);this.room=new T.Group();this.arena=new T.Group();this.scene.add(this.room,this.arena);this.arena.visible=false;this.ambient=new T.HemisphereLight(0xfff2dd,0x8e7a70,2.05);this.scene.add(this.ambient);let l=new T.DirectionalLight(0xffddbb,2.25);l.position.set(-4,7,4);this.scene.add(l);this.key=l;let f=new T.DirectionalLight(0xd9eeff,.85);f.position.set(4,3,-5);this.scene.add(f);this.fill=f;this.aud=[];this.chairs=[];this.roof=[];this.souls=[];this.npcs={};this.actors={};this.effects=[];this.ready=false;this.weaponAnimation=0;this.mode='';this.introTime=0;this.happyTime=0;this.shake=0;this.resize();}
 resize(){const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight);this.renderer.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix()}
 async load(progress){const loader=new GLTFLoader(),names=['theater-study','stagehand-rigged','colleague-rigged','mascot-rigged','comedian-rigged','crumpled-script','wet-floor-sign','capture-curtain','phone'];let loaded=0;const files=await Promise.all(names.map(n=>loader.loadAsync(assetURL(n+'.glb')).then(g=>{progress?.(++loaded/names.length);return g})));const g=Object.fromEntries(names.map((n,i)=>[n,files[i]]));this.source=g;const room=g['theater-study'].scene;this.room.add(room);this.room.updateMatrixWorld(true);
 const modelNodes=[];room.traverse(o=>{if(/^Audience (row1 \d+|R\d C\d)$/.test(o.name.replaceAll("_"," "))||/^Seat R\d C\d$/.test(o.name.replaceAll("_"," "))||o.name.replaceAll("_"," ")==='White ceiling'||o.name.replaceAll("_"," ").startsWith('Ceiling practical lamp'))modelNodes.push(o)});
 // First row roots are authored with absolute child positions. Reparent around each seat's actual local centre.
 for(const node of modelNodes){let nodeName=node.name.replaceAll("_"," ");let am=nodeName.match(/^Audience (?:row1 (\d+)|R(\d) C(\d))$/),cm=nodeName.match(/^Seat R(\d) C(\d)$/);
 if(am){const r=am[1]?0:+am[2]-1,c=am[1]?+am[1]-1:+am[3]-1,id=r*7+c,x=(c-3)*1.12,z=1.86-r*1.48;const pivot=new T.Group();pivot.position.set(x,0,z);this.room.add(pivot);this.room.updateMatrixWorld(true);pivot.attach(node);this.aud[id]=this.makeAudience(pivot,node);}
 else if(cm){const id=(+cm[1]-1)*7+(+cm[2]-1);const pivot=new T.Group();pivot.position.copy(node.getWorldPosition(new T.Vector3()));this.room.add(pivot);this.room.updateMatrixWorld(true);pivot.attach(node);this.bake(pivot);pivot.rotation.x=Math.PI/2;pivot.updateMatrixWorld(true);let restY=Math.max(0,-new T.Box3().setFromObject(pivot).min.y);pivot.rotation.x=0;this.chairs[id]={pivot,home:pivot.position.clone(),restY}}
 else {this.roof.push({o:node,y:node.position.y,z:node.position.z})}
 }
 if(this.aud.filter(Boolean).length!==35||this.chairs.filter(Boolean).length!==35)throw Error("Theater nodes missing: "+this.aud.filter(Boolean).length+"/"+this.chairs.filter(Boolean).length);
 // Static room meshes optimized into a few material buckets. Keep animated ceiling separate.
 this.bake(room,new Set(this.roof.map(a=>a.o)));room.scale.set(1.23,1,1.15);for(const [key,n,h] of [['staff','stagehand-rigged',1.83],['peer','colleague-rigged',1.83],['mascot','mascot-rigged',1.45]]){this.npcs[key]=createActor(g[n],{height:h});this.room.add(this.npcs[key].root)}
 for(const [key,n] of [['staff','stagehand-rigged'],['peer','colleague-rigged']]){this.actors[key]=createActor(g[n],{height:1.83});this.arena.add(this.actors[key].root);this.actors[key].root.visible=false}
 // Reuse the theater's actual chair; it is held by the rig's hand bone.
 const chairProp=this.chairs[0].pivot.clone(true);chairProp.position.set(0,0,0);chairProp.rotation.set(0,0,0);chairProp.scale.setScalar(.76);
 this.mascotChair=new T.Group();this.mascotChair.add(chairProp);this.npcs.mascot.attach(this.mascotChair,'R',[0,.04,.12],[.9,0,-.65]);this.mascotChair.visible=false;
 this.makeArena();this.makeWeapon();this.paper=g['crumpled-script'].scene;this.arena.add(this.paper);this.paper.visible=false;this.paperPool=[this.paper];this.sign=g['wet-floor-sign'].scene;this.curtain=g['capture-curtain'].scene;this.actors.staff.attach(this.sign,'R',[0,-.10,.04]);this.actors.staff.attach(this.curtain,'L',[0,-.20,.06]);this.sign.visible=false;this.curtain.visible=false;this.makeCrow();this.makeFeel();this.ready=true;return this;}
 // Merge only compatible mesh data by material; static parts no longer create hundreds of draw calls.
 bake(group,excluded=new Set()){group.updateMatrixWorld(true);const inv=group.matrixWorld.clone().invert(),buckets=new Map();let meshes=[];group.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&!excluded.has(o)&&!Array.isArray(o.material)){let g=o.geometry.clone();if(g.index){const non=g.toNonIndexed();g.dispose();g=non}if(!g.attributes.normal)g.computeVertexNormals();if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);g.applyMatrix4(inv.clone().multiply(o.matrixWorld));const k=o.material.uuid;if(!buckets.has(k))buckets.set(k,{m:o.material,gs:[],os:[]});let b=buckets.get(k);b.gs.push(g);b.os.push(o);}});
 for(let b of buckets.values()){let g=mergeGeometries(b.gs,false);if(g){let mm=new T.Mesh(g,b.m);group.add(mm);for(let o of b.os)o.removeFromParent()}for(let gg of b.gs)gg.dispose()}
 }
 makeAudience(pivot,node){
 const head=new T.Group(),body=new T.Group(),legs=new T.Group();pivot.add(head,body,legs);head.name='PoseHead';body.name='PoseBody';legs.name='SeatedLegs';let items=[];node.traverse(o=>{if(o.isMesh)items.push(o)});
 const norm=n=>n.replace(/[^a-z]/gi,'').toLowerCase(),face=items.find(o=>norm(o.name).includes('sculptedface')),torso=items.find(o=>norm(o.name)==='sculptedtorso');
 const center=o=>new T.Box3().setFromObject(o).getCenter(new T.Vector3());
 let world=face?center(face):pivot.position.clone().add(new T.Vector3(0,1.52,0));head.position.copy(pivot.worldToLocal(world.clone()));const headY=head.position.y;
 const eyes=[],whites=[],brows=[],armParts=[[],[]];let mouth,cloth,shoeMat;
 for(let o of items){let n=norm(o.name);
 if(/seatedthigh|seatedshin|seatedshoe/.test(n)){if(n.includes('shoe'))shoeMat=o.material;else cloth=o.material;legs.attach(o)}
 else if(/^(arm|sleeve|handrestingonlap)$/.test(n)){/* Compare in world coordinates; the head-local conversion must not mutate world. */let side=center(o).x<world.x?0:1;armParts[side].push(o)}
 else if(/sculptedface|ear|ivoryeye|darkpupil|deadpanbrow|spectacle|nose|unamusedmouth|moustache|buzzcut|greycrown|greyclaycurl|haircap|hairside|pressedparting/.test(n)){head.attach(o);if(n.includes('unamusedmouth')){mouth=o;mouth.name='DeadpanMouth'}if(n.includes('darkpupil'))eyes.push(o);if(n.includes('ivoryeye'))whites.push(o);if(n.includes('deadpanbrow'))brows.push(o)}
 else body.attach(o)}
 head.updateWorldMatrix(true,true);let localCenter=o=>head.worldToLocal(center(o));
 const eyePairs=whites.map((w,i)=>{let c=localCenter(w),g=new T.Group();g.position.copy(c);head.add(g);g.attach(w);let pupil=eyes.reduce((best,e)=>!best||localCenter(e).distanceTo(c)<localCenter(best).distanceTo(c)?e:best,null);if(pupil)g.attach(pupil);return{g,pupil,base:pupil?.position.clone()}});
 const browPos=brows.map(o=>({o,y:o.position.y,rz:o.rotation.z}));
 let mc=mouth?localCenter(mouth):new T.Vector3(0,-.12,.25),mw=mouth?Math.max(.045,new T.Box3().setFromObject(mouth).getSize(new T.Vector3()).x*.63):.06;
 const dark=mat('#45332a'),smile=new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-mw,.012,0),new T.Vector3(0,-.042,.016),new T.Vector3(mw,.012,0)),12,.008,5,false),dark);smile.name='Smile';smile.position.copy(mc).add(new T.Vector3(0,0,.018));head.add(smile);smile.visible=false;
 const open=new T.Mesh(new T.SphereGeometry(1,14,10),dark);open.name='LaughMouth';open.position.copy(mc).add(new T.Vector3(0,-.009,.016));open.scale.set(mw*.93,.04,.012);head.add(open);open.visible=false;
 const tongue=new T.Mesh(new T.SphereGeometry(1,10,7),mat('#b77762'));tongue.position.set(0,-.45,.7);tongue.scale.set(.48,.34,.3);open.add(tongue);
 const arms=[];for(let side=0;side<2;side++){let arm=new T.Group();arm.name='PoseArm'+side;body.add(arm);let sleeve=armParts[side].find(o=>norm(o.name)==='sleeve');let c=shoulderAnchor(sleeve,torso,pivot)??(sleeve?pivot.worldToLocal(center(sleeve)):new T.Vector3(side? .33:-.33,1.04,.05));arm.position.copy(c);for(let o of armParts[side])arm.attach(o);this.bake(arm);arms.push(arm)}
 this.bake(body,new Set(arms.flatMap(a=>a.children.filter(o=>o.isMesh))));this.bake(legs);this.bake(head,new Set([mouth,smile,open,tongue,...eyes,...whites,...brows]));
 const standing=new T.Group();standing.name='StandingLegs';pivot.add(standing);let feet=[];for(let side of [-1,1]){let leg=new T.Group();leg.position.set(side*.18,.82,0);let calf=new T.Mesh(new T.CapsuleGeometry(.138,.46,4,9),cloth||mat('#5d534b'));calf.position.y=-.35;leg.add(calf);let shoe=new T.Mesh(new T.SphereGeometry(.15,10,7),shoeMat||mat('#3b3030'));shoe.scale.set(.9,.5,1.38);shoe.position.set(0,-.74,.10);leg.add(shoe);standing.add(leg);feet.push(leg)}standing.visible=false;
 return {pivot,head,headY,body,legs,standing,feet,arms,mouth,smile,open,tongue,eyePairs,browPos,eyes,home:pivot.position.clone()};
 }
 performAudience(v,a,s,dt,p){
 let e=audienceExpression(a,s,Math.hypot(p.x-a.x,p.z-a.z)<2.1),t=s.mode==='intro'?s.introElapsed||0:s.now,standing=a.state==='flee',phase=t*14+a.phase,pace=Math.min(1,(a.speed||0)/1.8),stride=Math.sin(phase)*pace,rise=standing?smoothstep(0,.24,s.now-(a.standAt??s.now)):0;
 const turn=standing?Math.atan2(Math.sin(a.yaw+Math.PI),Math.cos(a.yaw+Math.PI)):0,delta=Math.atan2(Math.sin(turn-v.pivot.rotation.y),Math.cos(turn-v.pivot.rotation.y));v.pivot.rotation.y+=delta*(1-Math.exp(-dt*13));const faceYaw=Math.atan2(p.x-a.x,p.z-a.z),headDelta=Math.atan2(Math.sin(faceYaw-v.pivot.rotation.y),Math.cos(faceYaw-v.pivot.rotation.y));
 v.head.rotation.y=T.MathUtils.lerp(v.head.rotation.y,T.MathUtils.clamp(headDelta,-1.35,1.35),1-Math.exp(-dt*10));v.head.rotation.x=T.MathUtils.lerp(v.head.rotation.x,e.laughing?-.14-.09*e.laugh:e.shocked?-.16:-.02,1-Math.exp(-dt*10));v.head.rotation.z=e.laughing?.035*Math.sin(t*7+a.phase):standing?.055*stride:0;
 for(let eye of v.eyePairs){eye.g.scale.y=Math.max(.1,(1-e.blink*.94)*(e.laughing?.7:e.shocked?1.1:1));if(eye.pupil&&eye.base){eye.pupil.position.copy(eye.base);eye.pupil.position.x+=T.MathUtils.clamp(headDelta*.009,-.016,.016)}}
 v.browPos.forEach(({o,y,rz},i)=>{o.position.y=y+(e.shocked?.032:e.laughing?.01:0);o.rotation.z=rz+(e.shocked?(i%2?-.16:.16):0)});
 const open=e.shocked||e.laughing&&e.laugh>.65;v.smile.visible=e.laughing&&!open;v.open.visible=open;v.open.scale.y=e.shocked?.043:.024+e.laugh*.023;v.tongue.visible=e.laughing;if(v.mouth)v.mouth.visible=!open&&!v.smile.visible;
 const action=s.now<(a.actionUntil??0)?a.action:null,act=action?Math.sin(Math.PI*T.MathUtils.clamp((s.now-a.actionAt)/(a.actionUntil-a.actionAt||1),0,1)):0,gesture=e.gesture;
 const bob=Math.abs(stride)*.055+(e.laughing?.014*Math.sin(t*11+a.phase):0)+(gesture==='C'?.04*Math.abs(Math.sin(t*9)):0);v.legs.visible=rise<.50;v.standing.visible=rise>=.50;v.body.position.y=.20*rise+bob;v.head.position.y=v.headY+.20*rise+bob;v.body.rotation.x=standing?-.065*pace:0;
 v.arms.forEach((arm,i)=>{let side=i?1:-1;arm.rotation.x=standing?-.3*rise+side*.46*stride:e.laughing?.065*Math.sin(t*10+a.phase+i):0;arm.rotation.z=standing?side*(.20+.32*pace+.12*Math.cos(phase+i)):e.laughing?side*.085*e.laugh:0});
 if(gesture==='B'&&Math.hypot(p.x-a.x,p.z-a.z)<2.8){v.arms[1].rotation.z=1.9+.28*Math.sin(t*10);v.arms[1].rotation.x=-.42;v.arms[0].rotation.z=-.25}
 if(gesture==='C'){const clap=.5+.5*Math.sin(t*13+a.phase);v.arms.forEach((arm,i)=>{arm.rotation.x=-1.25;arm.rotation.z=(i?1:-1)*(.44-.78*clap)})}
 if(action==='flail'){v.arms.forEach((arm,i)=>{arm.rotation.z=(i?1:-1)*(1.25+.38*Math.sin(t*15+i));arm.rotation.x=-.65*act})}
 if(action==='look'){v.head.rotation.y=T.MathUtils.clamp(headDelta+Math.sin(t*5)*.55,-1.35,1.35)}
 if(action==='pant'){v.body.rotation.x=.22*act;v.head.rotation.x=.16*act;v.arms.forEach((arm,i)=>{arm.rotation.x=-.55*act;arm.rotation.z=(i?1:-1)*.21})}
 if(action==='brake'){v.body.rotation.x=-.32*act;v.arms.forEach((arm,i)=>{arm.rotation.x=-.65*act;arm.rotation.z=(i?1:-1)*.65*act})}
 v.feet.forEach((f,i)=>{f.rotation.x=stride*(i?-.53:.53)+(action==='brake'?.3*act:0);f.position.y=.82+bob});
 v.pivot.rotation.x=action==='stumble'?.64*act:0;v.pivot.rotation.z=action==='stumble'?.35*act:0;v.pivot.position.y=(a.z>4.17?.43:0)-(action==='stumble'?.30*act:0);v.pivot.scale.setScalar(1);
 }
 makeArena(){let floor=new T.Mesh(new T.BoxGeometry(10.5,.18,12.9),mat('#95705b'));floor.position.y=-.12;this.arena.add(floor);for(let i=0;i<19;i++){const l=new T.Mesh(new T.BoxGeometry(10.4,.018,.026),mat('#604637'));l.position.set(0,0,-6+i*.66);this.arena.add(l)};for(const [x,z,w,d] of [[-5.22,0,.17,12.8],[5.22,0,.17,12.8],[0,-6.3,10.5,.17]]){const mesh=new T.Mesh(new T.BoxGeometry(w,4,d),mat('#483130'));mesh.position.set(x,2,z);this.arena.add(mesh)};for(let i=0;i<17;i++){let v=new T.Mesh(new T.CapsuleGeometry(.24,3.0,5,8),mat(i%2?'#81393b':'#9d4848'));v.position.set((i-8)*.52,1.92,-6.11);this.arena.add(v)};for(let side of [-1,1]){let line=new T.Mesh(new T.BoxGeometry(.06,.025,11.9),mat('#d5b45a'));line.position.set(side*4.55,0,0);this.arena.add(line)};}
 makeWeapon(){
 this.viewWeapon=new T.Group();this.cam.add(this.viewWeapon);
 this.micModel=new T.Group();this.standModel=new T.Group();this.viewWeapon.add(this.micModel,this.standModel);
 const handle=new T.Mesh(new T.CylinderGeometry(.051,.061,.36,12),mat('#424b4f'));handle.position.y=-.16;
 const mic=new T.Mesh(new T.SphereGeometry(.105,18,12),mat('#aeb0a4'));mic.scale.set(1,1.22,1);mic.position.y=.067;
 const ring=new T.Mesh(new T.TorusGeometry(.106,.012,6,18),mat('#596061'));ring.rotation.x=Math.PI/2;ring.position.y=.067;this.micModel.add(handle,mic,ring);
 const shaft=(top,bottom,length,y,color)=>{const m=new T.Mesh(new T.CylinderGeometry(top,bottom,length,16),mat(color));m.position.y=y;this.standModel.add(m);return m};
 shaft(.030,.036,.79,-.19,'#41494a');shaft(.023,.024,.54,.42,'#a7aaa0');shaft(.048,.048,.13,.15,'#373c3b');shaft(.044,.044,.19,-.20,'#343a3a');shaft(.16,.18,.055,-.60,'#434844');shaft(.125,.155,.032,-.635,'#242d2d');
 const knob=new T.Mesh(new T.SphereGeometry(.052,12,8),mat('#333a37'));knob.position.set(.057,.15,0);knob.scale.set(1,.64,.86);this.standModel.add(knob);
 const clip=new T.Mesh(new T.TorusGeometry(.047,.022,8,18,Math.PI*1.55),mat('#303d3c'));clip.position.y=.71;clip.rotation.y=Math.PI/2;clip.rotation.z=-.25;this.standModel.add(clip);
 this.standModel.visible=false;
 this.sweepTrail=new T.Mesh(new T.RingGeometry(.68,.73,48,1,.12,2.90),new T.MeshBasicMaterial({color:'#fff4c8',transparent:true,opacity:0,depthTest:false,depthWrite:false,side:T.DoubleSide}));this.sweepTrail.position.set(0,-.52,-1.35);this.sweepTrail.scale.set(1.65,.35,1);this.sweepTrail.visible=false;this.sweepTrail.renderOrder=20;this.cam.add(this.sweepTrail);
 }
 makeCrow(){let crow=new T.Group();const m=mat('#322e2c');const torso=new T.Mesh(new T.SphereGeometry(.14,10,8),m);torso.scale.set(1.5,1,1);crow.add(torso);let h=new T.Mesh(new T.SphereGeometry(.09,10,8),m);h.position.x=.18;crow.add(h);let beak=new T.Mesh(new T.ConeGeometry(.05,.13,8),mat('#c49b4c'));beak.rotation.z=-Math.PI/2;beak.position.x=.29;crow.add(beak);this.wings=[];for(let s of [-1,1]){let wing=new T.Mesh(new T.SphereGeometry(.14,8,6),m);wing.scale.set(1.3,.13,2.2);wing.position.z=s*.20;crow.add(wing);this.wings.push(wing)}this.room.add(crow);this.crow=crow;crow.scale.setScalar(1.85);crow.traverse(o=>{if(o.isMesh)o.material=new T.MeshBasicMaterial({color:o.material.color})});crow.visible=false;}
 soul(id){if(this.souls[id])return this.souls[id];let g=new T.Group(),m=mat('#fffdf4'),black=mat('#584744'),pink=mat('#e1b3a9');
 let b=new T.Mesh(new T.LatheGeometry([new T.Vector2(0,-.54),new T.Vector2(.07,-.35),new T.Vector2(.23,-.18),new T.Vector2(.315,.08),new T.Vector2(.28,.27),new T.Vector2(.16,.40),new T.Vector2(0,.44)],22),m);g.add(b);g.userData.arms=[];
 for(let side of [-1,1]){let eye=new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(side*.11-.053,.17,.277),new T.Vector3(side*.11,.105,.302),new T.Vector3(side*.11+.053,.17,.277)),10,.012,6,false),black);g.add(eye);
 let brow=new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(side*.11-.04,.25,.241),new T.Vector3(side*.11,.28,.249),new T.Vector3(side*.11+.04,.25,.241)),8,.008,5,false),black);g.add(brow);let cheek=new T.Mesh(new T.SphereGeometry(.051,10,8),pink);cheek.scale.set(1,.68,.22);cheek.position.set(side*.19,.055,.253);g.add(cheek);
 let arm=new T.Group();arm.position.set(side*.25,-.02,0);let hand=new T.Mesh(new T.SphereGeometry(.11,12,8),m);hand.scale.set(1.65,.64,.72);hand.position.x=side*.13;arm.add(hand);g.add(arm);g.userData.arms.push(arm)}
 let mouth=new T.Mesh(new T.SphereGeometry(.051,12,8),black);mouth.scale.set(.7,1.24,.22);mouth.position.set(0,.017,.317);g.add(mouth);let tail=new T.Mesh(new T.CapsuleGeometry(.073,.18,4,10),m);tail.position.y=-.48;tail.rotation.z=.36;g.add(tail);g.userData.tail=tail;this.room.add(g);g.visible=false;return this.souls[id]=g}
 makeFeel(){
  this.glowCache=new Map();this.glowing=new Map();this.activeGlow=new Set();
  this.spot=new T.SpotLight(0xffe3aa,0,7,.22,.65,1.2);this.spotTarget=new T.Object3D();this.spot.target=this.spotTarget;this.scene.add(this.spot,this.spotTarget);this.beam=new T.Mesh(new T.ConeGeometry(.55,1,24,1,true),new T.MeshBasicMaterial({color:0xffe4a9,transparent:true,opacity:.085,depthWrite:false,side:T.DoubleSide}));this.beam.visible=false;this.scene.add(this.beam);
  this.swingAge=9;this.swingWeapon='mic';this.dodgeAge=9;this.kick=0;this.walkPhase=0;this.fov=74;this.reactionPeer=9;this.reactionStaff=9;
  this.heldPaper=new T.Group();const mesh=this.source['crumpled-script'].scene.clone(true),box=new T.Box3().setFromObject(mesh),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());mesh.position.sub(center);this.heldPaper.add(mesh);this.heldPaper.scale.setScalar(.23/Math.max(size.x,size.y,size.z,.01));this.cam.add(this.heldPaper);this.heldPaper.position.set(.42,-.48,-.85);this.heldPaper.visible=false;
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(24*3),3));geo.setDrawRange(0,0);this.trail=new T.Points(geo,new T.PointsMaterial({color:'#fff1bb',size:.075,sizeAttenuation:true,depthTest:true}));this.arena.add(this.trail);this.trail.visible=false;
  this.dust=[];let geom=new T.IcosahedronGeometry(.055,0),colors=['#f4d88d','#f4e8cb','#b98f6a'];for(let i=0;i<54;i++){let m=new T.Mesh(geom,new T.MeshBasicMaterial({color:colors[i%3],transparent:true}));m.visible=false;this.scene.add(m);this.dust.push({m,life:0,max:1,v:new T.Vector3()})}
 }
 burst(e,count=12){if(!this.dust)return;for(let i=0;i<count;i++){const d=this.dust.find(x=>x.life<=0);if(!d)break;let a=i/count*Math.PI*2,force=e.type==='chairLand'?1.1:2.4;d.life=d.max=.25+(i%4)*.065;d.m.visible=true;d.m.position.set(e.x||0,e.y??.15,e.z||0);d.v.set(Math.cos(a)*force,.8+(i%3)*.55,Math.sin(a)*force);d.m.scale.setScalar(.6+(i%3)*.4);d.m.material.opacity=1}}
 glow(root,power){if(!root)return;let meshes=this.glowCache.get(root);if(!meshes&&power>0){meshes=[];root.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material)&&o.material.emissive){let original=o.material,lit=original.clone();meshes.push({o,original,lit});}});this.glowCache.set(root,meshes)}if(!meshes)return;for(const {o,original,lit} of meshes){if(power>0){lit.emissive.set('#ffcb62');lit.emissiveIntensity=power;o.material=lit}else o.material=original}if(power>0)this.activeGlow.add(root);else this.activeGlow.delete(root)}
 lighting(s,t,dt){const id=s.overlay?.kind==='真心笑的观众'?s.overlay.id:undefined;const target=Number.isInteger(id)?this.aud[id]?.head:null;let bright=s.mode==='intro'?(introPhase(t)==='closeup'||introPhase(t)==='peer'?.63:.38+.62*smoothstep(8.15,9.35,t)):target?.32:1;
 if(this.ambient){this.ambient.intensity=2.05*bright;this.key.intensity=2.25*bright;this.fill.intensity=.85*bright}
 if(this.scene.background?.isColor)this.scene.background.set('#29252b').lerp(new T.Color('#b9dbea'),s.mode==='intro'?smoothstep(8.15,9.35,t):1);
 this.spot.intensity=target?34:0;this.beam.visible=!!target;if(target){let p=target.getWorldPosition(new T.Vector3());const offset=new T.Vector3(0,2.15,.42);this.spot.position.copy(p).add(offset);this.spotTarget.position.copy(p);this.beam.position.copy(p).addScaledVector(offset,.5);this.beam.scale.y=offset.length();this.beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),offset.normalize())}
 const desired=new Map();for(const [key,life] of this.glowing){let remaining=life-dt;if(remaining<=0){this.glowing.delete(key);continue}this.glowing.set(key,remaining);let strength=.65+remaining*2.6;const add=o=>{if(o)desired.set(o,strength)};if(key==='weapon')add(this.viewWeapon);else if(key==='paper')add(this.heldPaper);else if(key==='peer'||key==='staff')add(this.actors[key]?.root);else{add(this.aud[key]?.pivot);add(this.souls[key])}}
 for(const root of [...this.activeGlow])if(!desired.has(root))this.glow(root,0);for(const [root,power] of desired)this.glow(root,power);
 }
 event(e){
  if(e.type==='swap'){this.swingAge=9;this.swingWeapon=e.weapon}if(e.type==='swing'||e.type==='counter'||e.type==='throw'){this.swingAge=0;this.swingWeapon=e.type==='swing'?e.weapon:this.swingWeapon;this.kick=Math.max(this.kick,.035)}
  if(['hit','paperHit','counter'].includes(e.type)){this.glowing.set(e.type==='paperHit'?'paper':'weapon',.5);this.glowing.set(e.type==='hit'?e.id:e.type==='paperHit'?'peer':'staff',.5);this.shake=e.type==='hit'?.033:.045;this.kick=.085;if(e.type!=='counter')this.burst(e,14)}
  if(e.type==='mascotSwing'){this.npcs.mascot?.play('Wave',{once:true,restart:true,duration:e.duration,returnTo:'Walk'})}if(e.type==='mascotHurt'){this.shake=.13;this.kick=.19}if(e.type==='mascotChase'){this.npcs.mascot?.play('Walk',{restart:true,rate:1.6})}if(e.type==='hurt'){this.shake=.065;this.kick=.13}if(e.type==='dodge'){this.dodgeAge=0;this.shake=.012}
  if(e.type==='chair'||e.type==='chairLand')this.burst(e,e.type==='chair'?8:5);
  if(e.type==='windup'&&this.actors.staff)this.actors.staff.play(e.weapon==='sign'?'Swing':'Catch',{once:true,restart:true,duration:e.duration});if(e.type==='paperHit')this.reactionPeer=0;if(e.type==='counter')this.reactionStaff=0;if(e.type==='paperHit')this.actors.peer?.play('HitReact',{once:true,restart:true,returnTo:'Run'});if(e.type==='counter')this.actors.staff?.play('HitReact',{once:true,restart:true});
 }
 startNew(){this.dialogueCamera?.reset();this.glowing.clear();for(const root of [...this.activeGlow])this.glow(root,0);this.introTime=0;this.happyTime=0;this.mode='';this.swingAge=9;this.dodgeAge=9;this.kick=0;this.shake=0;this.walkPhase=0;this.fov=74;this.reactionPeer=9;this.reactionStaff=9;for(const paper of this.paperPool||[])paper.visible=false;this.cam.fov=74;this.cam.updateProjectionMatrix();if(this.happyGroup){this.room.remove(this.happyGroup);this.happyGroup=null}if(this.npcs.mascot)this.npcs.mascot.root.visible=true;if(this.mascotChair)this.mascotChair.visible=false;for(let g of this.souls)if(g)g.visible=false;for(let d of this.dust||[]){d.life=0;d.m.visible=false}}
 update(s,dt,introElapsed,preview=null,cinematicTime=null){if(!this.ready)return;this.dialogueCamera?.restore();s.introElapsed=introElapsed;const p=s.player;let arena=s.mode==='peer'||s.mode==='staff';this.room.visible=!arena;this.arena.visible=arena;this.viewWeapon.visible=!s.overlay&&(s.mode==='play'||s.mode==='staff');this.micModel.visible=s.weapon==='mic';this.standModel.visible=s.weapon==='stand';this.swingAge+=dt;this.dodgeAge+=dt;this.reactionPeer+=dt;this.reactionStaff+=dt;this.kick*=Math.exp(-dt*13);this.shake*=Math.exp(-dt*18);
 const w=weaponPose(s.weapon,this.swingAge);let speed=Math.hypot(p.vx,p.vz);this.walkPhase+=speed*dt*3.6;
 this.viewWeapon.position.set(w.x+Math.sin(this.walkPhase)*Math.min(.023,speed*.007),w.y+Math.sin(this.walkPhase*2)*Math.min(.018,speed*.005),w.z);this.viewWeapon.rotation.set(w.rx,w.ry,w.rz);
 this.sweepTrail.visible=this.viewWeapon.visible&&w.trail>.01;this.sweepTrail.material.opacity=w.trail*.68;

 let aim=!!preview,dodge=s.now<s.dodgeUntil;
 this.heldPaper.visible=!s.overlay&&s.mode==='peer';const toss=s.mode==='peer'?Math.max(0,1-this.swingAge/.11):0;this.heldPaper.position.set(.43-toss*.16-(aim?.18:0),-.48+toss*.18+(aim?.12:0),-.83-toss*.28);this.heldPaper.rotation.set(.12,aim?.4:0,.15);this.trail.visible=aim;this.trail.geometry.setDrawRange(0,preview?.points.length||0);if(preview){let a=this.trail.geometry.attributes.position;preview.points.forEach((v,i)=>a.setXYZ(i,v.x,v.y,v.z));a.needsUpdate=true;this.trail.geometry.computeBoundingSphere();this.trail.material.color.set(preview.valid?'#c7d79a':'#fff1bb')}
 this.fov=T.MathUtils.lerp(this.fov,aim?63:dodge?80:74,1-Math.exp(-dt*12));if(Math.abs(this.cam.fov-this.fov)>.02){this.cam.fov=this.fov;this.cam.updateProjectionMatrix()}
 for(let d of this.dust||[]){if(d.life<=0)continue;d.life-=dt;if(d.life<=0){d.m.visible=false;continue}d.m.position.addScaledVector(d.v,dt);d.v.y-=4*dt;d.m.material.opacity=d.life/d.max;d.m.scale.setScalar(.5+.5*d.life/d.max)}
 if(s.mode==='intro'){this.introTime=introElapsed;this.cam.position.set(0,2.24,7.1);const tilt=.55*smoothstep(8.15,8.65,introElapsed)*(1-smoothstep(8.95,9.75,introElapsed));this.cam.rotation.set(-.13+tilt,0,0,'YXZ');const crow=introCrow(introElapsed);this.crow.visible=crow.visible;this.crow.position.set(-6+12*crow.progress,2.88,2.6);for(let i=0;i<2;i++)this.wings[i].rotation.x=Math.sin(introElapsed*22)*(i===0?1:-1)*.85}
 else{this.crow.visible=false;this.cam.position.set(p.x+Math.cos(p.yaw)*Math.sin(this.walkPhase)*Math.min(.018,speed*.006),p.eye+Math.sin(this.walkPhase*2)*Math.min(.033,speed*.01),p.z);this.cam.rotation.set(p.pitch+this.kick+Math.sin(this.swingAge*70)*this.shake,p.yaw+Math.cos(this.swingAge*64)*this.shake,(dodge?.045*Math.sin(this.dodgeAge/.29*Math.PI):0)+Math.sin(this.walkPhase)*Math.min(.009,speed*.003),'YXZ')}
 let roofT=s.mode==='intro'?Math.max(0,introElapsed-8.15):2;for(let r of this.roof){r.o.position.y=r.y+Math.min(30,roofT*roofT*8);r.o.position.z=r.z+roofT*.9;r.o.visible=roofT<1.45}
 if(!arena){for(let a of s.audience){let v=this.aud[a.id];if(!v)continue;v.pivot.position.set(a.x,0,a.z);this.performAudience(v,a,s,dt,p);v.pivot.visible=a.state!=='soul';
 if(a.state==='soul'){let k=soulPose(a,s.now),age=k.age;v.pivot.visible=age<.23;if(v.pivot.visible){let f=smoothstep(0,.23,age);v.pivot.scale.set(1+.20*Math.sin(f*Math.PI),1-.57*f,1+.16*f);v.head.rotation.z=.36*f;v.open.visible=true;v.smile.visible=false;if(v.mouth)v.mouth.visible=false}
 let so=this.soul(a.id);so.visible=k.visible;so.position.set(k.x,k.y,k.z);so.rotation.y=k.yaw;so.rotation.z=k.roll;so.scale.set(k.scale*(1+.07*k.flap),k.scale*(1-.04*k.flap),k.scale);so.userData.arms.forEach((arm,i)=>arm.rotation.z=(i?1:-1)*(.28+.36*k.flap));so.userData.tail.rotation.z=.36+.25*k.flap
 }else if(this.souls[a.id])this.souls[a.id].visible=false}
 for(let c of s.chairs){let v=this.chairs[c.id];if(!v)continue;v.pivot.visible=c.state!=='gone';v.pivot.position.set(c.x,(c.y||0)+(c.state==='rest'?v.restY:0),c.z);v.pivot.rotation.set(c.rx||0,0,c.rz||0)}
 for(let n of s.npcs){let actor=this.npcs[n.key];actor.root.position.set(n.x,0,n.z);actor.root.rotation.y+=Math.atan2(Math.sin(n.yaw+Math.PI-actor.root.rotation.y),Math.cos(n.yaw+Math.PI-actor.root.rotation.y))*(1-Math.exp(-dt*10));const chasing=n.key==='mascot'&&['chase','windup','lastHit'].includes(s.mascot?.phase);if(n.key==='mascot'){this.mascotChair.visible=chasing&&s.mode==='play';const swing=chasing&&s.mascot.phase==='windup'?Math.max(0,Math.min(1,1-(s.mascot.at-s.now)/.42)):0;this.mascotChair.rotation.set(.9-1.85*Math.sin(swing*Math.PI),.55*Math.sin(swing*Math.PI),-.65+1.65*swing);actor.root.rotation.x=chasing?-.10:0;actor.root.rotation.z=chasing?.07*Math.sin(s.now*15):0}
 if(!actor.isOneShot)actor.play(n.speed>.19?'Walk':'Idle',{rate:chasing?1.65:1});actor.update(dt)}
 } else if(s.arena){for(let k of ['peer','staff'])this.actors[k].root.visible=k===s.mode;let a=this.actors[s.mode],e=s.arena.enemy;let react=s.mode==='peer'?this.reactionPeer:this.reactionStaff,flop=react<.6?Math.sin(react/.6*Math.PI):0;a.root.position.set(e.x,.14*flop,e.z);a.root.scale.set(1+.12*flop,1-.13*flop,1+.1*flop);a.root.rotation.z=.13*flop;a.root.rotation.y+=Math.atan2(Math.sin(e.yaw+Math.PI-a.root.rotation.y),Math.cos(e.yaw+Math.PI-a.root.rotation.y))*(1-Math.exp(-dt*12));if(s.mode==='peer'&&!a.isOneShot)a.play(e.speed>.15?'Run':'Idle');a.update(dt);this.sign.visible=s.mode==='staff'&&s.arena.weapon==='sign';this.curtain.visible=s.mode==='staff'&&s.arena.weapon==='curtain';while(this.paperPool.length<s.projectiles.length){const model=this.paper.clone(true);this.arena.add(model);this.paperPool.push(model)}for(let i=0;i<this.paperPool.length;i++){const model=this.paperPool[i],b=s.projectiles[i];model.visible=!!b;if(b){model.position.set(b.x,b.y,b.z);model.rotation.set(b.age*12,b.age*8,0)}}}
 this.cinematicCamera(s,introElapsed);
 this.lighting(s,introElapsed,dt);if(s.mode==='happy')this.happy(s,dt,cinematicTime);this.cam.updateMatrixWorld(true);this.crowScreen=this.crow.visible?this.crow.getWorldPosition(new T.Vector3()).project(this.cam):null;if(this.dialogueCamera?.currentRoot)this.dialogueCamera.render();else this.renderer.render(this.scene,this.cam);
 }
 // Keep dialogue camera independent of the player and frame the speaker away from the panel.
 cinematicCamera(s,t){
 const phase=s.mode==='intro'?introPhase(t):null,subject=dialogueSubject(s);
 if(subject){(this.dialogueCamera??=new DialogueCamera(this)).apply(s,subject,this.dialogueRegion);return}
 this.dialogueCamera?.reset();
 if(!subject&&phase!=='closeup'&&phase!=='peer')return;
 let audience=subject?.key==='audience'||phase==='closeup',key=subject?.key||'peer',p,actor,v;
 if(audience){v=this.aud[subject?.id??introBigGuy(s)];if(!v)return;
 // Head looks at the cinematic camera, not the frozen player behind it.
 v.pivot.rotation.y=0;v.head.rotation.set(0,0,0);v.pivot.updateWorldMatrix(true,true);p=v.head.getWorldPosition(new T.Vector3());
 if(phase==='closeup'){v.smile.visible=false;v.open.visible=false;if(v.mouth)v.mouth.visible=true}
 }else{actor=(subject?.arena?this.actors:this.npcs)[key];if(!actor)return;actor.root.rotation.y=0;actor.root.updateWorldMatrix(true,true);p=actor.root.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,key==='mascot'?1.03:1.48,0))}
 const close=phase==='closeup',distance=close?mix(1.38,.94,smoothstep(4.65,5.9,t)):audience?1.12:1.65,fov=close?43:subject?48:50;
 // Camera looks toward the character from the open front; use a small safe side shift only at the room edge.
 const side=p.z+distance>7.85?-1:1;if(side<0){if(v)v.pivot.rotation.y=Math.PI;else if(actor)actor.root.rotation.y=Math.PI}this.cam.position.set(p.x,p.y+.06,p.z+side*distance);let actual=distance;
 const offset=subject?.50*Math.tan(fov*Math.PI/360)*this.cam.aspect*actual:0;
 this.cam.lookAt(p.x+side*offset,p.y-(subject?.14:close?.02:.10),p.z);this.cam.fov=fov;this.cam.updateProjectionMatrix();
 }
 happy(s,dt,cinematicTime=null){this.viewWeapon.visible=false;this.heldPaper.visible=false;this.trail.visible=false;
 // Keep the finale audience procession unobstructed. Gameplay soul poses remain intact.
 for(const soul of this.souls)if(soul)soul.visible=false;
 if(!this.happyGroup){this.happyTime=0;this.happyGroup=new T.Group();this.room.add(this.happyGroup);const hero=createActor(this.source['comedian-rigged'],{height:1.78});this.happyGroup.add(hero.root);this.happyActors=[{root:hero.root,actor:hero,origin:new T.Vector3(0,.43,6.5)}];hero.play('Walk');
 for(const a of s.audience.filter(a=>a.found)){const v=this.aud[a.id],cl=v.pivot.clone(true);cl.scale.setScalar(1);cl.rotation.set(0,0,0);cl.getObjectByName('PoseHead').visible=true;cl.getObjectByName('PoseHead').rotation.set(0,0,0);cl.getObjectByName('PoseBody').visible=true;cl.getObjectByName('PoseBody').rotation.set(0,0,0);cl.getObjectByName('SeatedLegs').visible=false;cl.getObjectByName('StandingLegs').visible=true;cl.getObjectByName('PoseHead').position.y=v.headY+.2;cl.getObjectByName('PoseBody').position.y=.2;if(cl.getObjectByName('DeadpanMouth'))cl.getObjectByName('DeadpanMouth').visible=false;cl.getObjectByName('Smile').visible=true;cl.getObjectByName('LaughMouth').visible=false;this.happyGroup.add(cl);v.pivot.visible=false;let first=a.x<0?-1:1;this.happyActors.push({root:cl,origin:new T.Vector3(a.x,0,a.z),side:first})}
 this.happyFrog=createActor(this.source['mascot-rigged'],{height:1.3});this.happyGroup.add(this.happyFrog.root);this.happyFrog.play('Walk');this.hearts=[];for(let i=0;i<18;i++){let shape=new T.Shape();shape.moveTo(0,0);shape.bezierCurveTo(-.3,.25,-.4,.5,0,.29);shape.bezierCurveTo(.4,.5,.3,.25,0,0);let heart=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:['#e9638b','#ff9fbc','#f588a9'][i%3],side:T.DoubleSide}));this.happyGroup.add(heart);this.hearts.push(heart)}
 }
 for(const a of s.audience.filter(a=>a.found))this.aud[a.id].pivot.visible=false;this.npcs.mascot.root.visible=false;
 this.happyTime=cinematicTime??(this.happyTime+dt);let t=this.happyTime,h=happyTimeline(t),n=this.happyActors.length;this.happyGroup.position.set(0,h.up,0);
 for(let i=0;i<n;i++){let a=this.happyActors[i],ang=2*Math.PI*i/n+h.angle,target=new T.Vector3(Math.sin(ang)*h.radius,.43,5.4+Math.cos(ang)*h.radius);
 const walk=h.gather;let x=mix(a.origin.x,target.x,walk),z=mix(a.origin.z,target.z,walk);if(i&&walk<1){let side=a.side,edge=side*4.15;if(walk<.30){x=mix(a.origin.x,edge,smoothstep(0,.30,walk));z=a.origin.z}else if(walk<.72){x=edge;z=mix(a.origin.z,4.75,smoothstep(.30,.72,walk))}else{x=mix(edge,target.x,smoothstep(.72,1,walk));z=mix(4.75,target.z,smoothstep(.72,1,walk))}}
 let y=walk<.72&&i?0:mix(a.origin.y,.43,smoothstep(.72,1,walk));if(!i)y=.43;
 let dance=h.spin*.105*Math.abs(Math.sin(t*6+i));a.root.position.set(x,y+dance,z);a.root.rotation.y=walk<.97?Math.atan2(target.x-x,target.z-z):ang+Math.PI;
 if(a.actor){a.actor.play(walk<.96?'Walk':'Celebrate');a.actor.update(dt)}else{let st=a.root.getObjectByName('StandingLegs'),stride=Math.sin(t*13+i)*(.55*(1-walk)+.20*h.spin);st.children.forEach((f,j)=>{f.rotation.x=stride*(j?1:-1)});for(let j=0;j<2;j++){let arm=a.root.getObjectByName('PoseArm'+j);if(arm){arm.rotation.z=(j?1:-1)*(.3+h.spin*.78);arm.rotation.x=Math.sin(t*8+i)*.23}}}
 }
 let f=this.happyFrog.root,fg=smoothstep(.1,2.5,t),fa=h.angle*.6+.55;f.position.set(mix(4.1,Math.cos(fa)*2.13,fg),mix(0,.43,fg)-h.up+.23*h.spin*Math.abs(Math.sin(t*10)),mix(-.6,5.4+Math.sin(fa)*2.13,fg));f.rotation.y=fg<.96?Math.atan2(-f.position.x,5.4-f.position.z):fa+Math.PI/2;this.happyFrog.play(fg<.96?'Walk':'Celebrate');this.happyFrog.update(dt);
 const camera=happyCameraPose(t,h);this.cam.position.set(camera.x,camera.y,camera.z);this.cam.lookAt(0,camera.targetY,5.4);this.cam.fov=camera.fov;this.cam.updateProjectionMatrix();
 for(let i=0;i<this.hearts.length;i++){const heart=this.hearts[i],p=happyHeartPose(t,i,h);heart.visible=p.visible;heart.position.set(p.x,p.y,p.z);heart.lookAt(this.cam.position);heart.scale.setScalar(p.scale)}

 }
}
