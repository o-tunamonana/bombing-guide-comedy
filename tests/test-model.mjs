import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {readFile} from 'node:fs/promises';import {Graphic} from '../src/render.mjs';import {createGame} from '../src/core.mjs';import assert from 'node:assert/strict';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
GLTFLoader.prototype.loadAsync=async function(url){let b=await readFile(new URL("../web/"+url,import.meta.url));return this.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'./assets/')};
let g=Object.create(Graphic.prototype);Object.assign(g,{scene:new T.Scene(),cam:new T.PerspectiveCamera(74,1,.06,90),room:new T.Group(),arena:new T.Group(),aud:[],chairs:[],roof:[],souls:[],npcs:{},actors:{},effects:[],ready:false,weaponAnimation:0,shake:0,introTime:0,happyTime:0,mode:'',renderer:{render(){}}});g.scene.add(g.cam,g.room,g.arena);await g.load(()=>{});assert.equal(g.aud.length,35);assert.equal(g.chairs.length,35);let s=createGame({seed:1});g.update(s.s,.025,1);s.introDone();g.update(s.s,.025,6);s.s.audience[0].state='soul';s.s.audience[0].soulStart=0;g.update(s.s,.025,6);let n=s.s.npcs[0];Object.assign(s.s.player,{x:n.x,z:n.z+1,yaw:0});s.interact();s.choose('peer');g.update(s.s,.025,6);console.log('PASS GLTF scene parsed, 35 seats, 35 audience, actor skeletons and runtime update (non-WebGL)');
const seat=g.aud[8];s.s.mode='play';s.s.audience[8].state='flee';s.s.audience[8].standAt=s.s.now-1;s.s.audience[8].speed=2;g.update(s.s,.025,6);assert.equal(seat.standing.visible,true);assert.equal(seat.legs.visible,false);assert.ok(seat.feet.every(f=>Number.isFinite(f.rotation.x)));
s.s.mode='play';s.s.chairs[8].state='rest';s.s.chairs[8].rx=Math.PI/2;g.update(s.s,.025,6);assert.equal(g.chairs[8].pivot.visible,true);assert.equal(g.chairs[8].pivot.rotation.x,Math.PI/2);
s.s.mode='peer';s.s.arena={enemy:{x:0,z:-1.4,yaw:0,speed:1},chargeAt:s.s.now,weapon:'sign'};g.update(s.s,.025,6,{points:[{x:0,y:1,z:0},{x:0,y:1,z:-1}],valid:true,power:.5});assert.equal(g.trail.visible,true);assert.equal(g.trail.geometry.drawRange.count,2);s.s.projectiles=[{x:0,y:1,z:0,age:.1},{x:1,y:1,z:-1,age:.2},{x:-1,y:1,z:-2,age:.3}];g.update(s.s,0,6);assert.equal(g.paperPool.filter(p=>p.visible).length,3);assert.equal(g.heldPaper.visible,true);s.s.projectiles=[];g.update(s.s,0,6);assert.equal(g.paperPool.filter(p=>p.visible).length,0);
s.s.mode='happy';s.s.audience[8].found=true;g.update(s.s,.025,6);assert.ok(g.happyGroup);assert.equal(g.happyActors[1].root.getObjectByName('StandingLegs').visible,true);assert.equal(seat.pivot.visible,false);
g.update(s.s,.025,6,null,9);assert.ok(g.happyGroup.position.y>4);assert.ok(g.hearts.every(h=>h.visible));assert.ok(g.cam.position.y>6);g.startNew();assert.equal(g.happyGroup,null);console.log('PASS standing pose, lasting toppled chair, aiming preview and happy ending scene graph');
g.startNew();const x=createGame({seed:10});g.update(x.s,.025,1);assert.equal(g.beam.visible,false);x.introDone();const a=x.s.audience.find(a=>a.genuine);x.s.overlay={kind:'真心笑的观众',id:a.id};g.update(x.s,.025,6);assert.equal(g.beam.visible,true);assert.ok(g.spot.intensity>0);x.s.overlay=null;g.update(x.s,.025,6);assert.equal(g.beam.visible,false);const victim=x.s.audience.find(a=>!a.genuine);g.event({type:'hit',id:victim.id,x:victim.x,z:victim.z});g.update(x.s,.025,6);assert.ok(g.activeGlow.has(g.viewWeapon));assert.ok(g.activeGlow.has(g.aud[victim.id].pivot));for(let i=0;i<21;i++)g.update(x.s,.025,6);assert.equal(g.activeGlow.size,0);console.log('PASS genuine spotlight and isolated material glow restored after half second');
const {introBigGuy}=await import('../src/performance.mjs');let z=createGame({seed:42});g.startNew();g.cam.aspect=2.05;g.update(z.s,.025,2.8);assert.equal(g.crow.visible,true);assert.ok(g.crowScreen&&Number.isFinite(g.crowScreen.x));g.update(z.s,.025,5.2);assert.equal(g.crow.visible,false);assert.equal(g.cam.fov,43);const big=g.aud[introBigGuy(z.s)];let head=big.head.getWorldPosition(new T.Vector3()).project(g.cam);assert.ok(Math.abs(head.x)<.05&&Math.abs(head.y)<.1);assert.equal(big.smile.visible,false);g.update(z.s,.025,8.7);assert.ok(g.roof.some(r=>r.o.position.y>r.y));z.introDone();const truth=z.s.audience.find(a=>a.genuine);z.s.overlay={kind:'真心笑的观众',id:truth.id};g.update(z.s,.025,9.8);assert.equal(g.viewWeapon.visible,false);assert.equal(g.beam.visible,true);let face=g.aud[truth.id].head.getWorldPosition(new T.Vector3()).project(g.cam);assert.ok(face.x<-.06&&face.x>-.94&&Math.abs(face.y)<.92);for(let kind of ['同行','场务','奶蛙']){z.s.overlay={kind};g.update(z.s,.025,9.8);assert.equal(g.viewWeapon.visible,false);assert.equal(g.beam.visible,false);assert.equal(g.cam.fov,48)}z.s.overlay=null;g.update(z.s,.025,9.8);assert.equal(g.viewWeapon.visible,true);assert.equal(g.cam.fov,74);assert.equal(g.beam.visible,false);assert.ok(Math.abs(g.cam.position.z-z.s.player.z)<.001);console.log('PASS crow, big guy face framing, roof motion and all four dialogue cameras restore player');
assert.equal(g.micModel.visible,true);assert.equal(g.standModel.visible,false);
assert.equal(z.swapWeapon(),true);for(const e of z.drain())g.event(e);g.update(z.s,.025,9.8);assert.equal(g.micModel.visible,false);assert.equal(g.standModel.visible,true);assert.ok(g.standModel.children.length>g.micModel.children.length);
g.event({type:'swing',weapon:'stand'});g.update(z.s,.24,9.8);assert.ok(g.sweepTrail.visible);assert.ok(g.viewWeapon.position.x<0);assert.ok(g.viewWeapon.rotation.z>1.4);
g.update(z.s,.4,9.8);assert.equal(g.sweepTrail.visible,false);assert.ok(g.viewWeapon.position.x>0);assert.ok(z.swapWeapon());for(const e of z.drain())g.event(e);g.update(z.s,.025,9.8);assert.equal(g.micModel.visible,true);assert.equal(g.standModel.visible,false);
console.log('PASS actual separate weapon geometry, swap visibility, horizontal swing trail, full recovery');
const {receiptScene}=await import('../src/receipt-art.mjs');
for(let seed of [1,42,80]){const q=createGame({seed});q.s.audience.filter(a=>a.genuine).forEach(a=>a.found=true);q.s.found=q.s.genuineCount;q.s.ending='happy';g.startNew();q.s.mode='happy';g.update(q.s,.025,9.8,null,10.5);const original=g.happyActors.map(a=>({root:a.root,parent:a.root.parent,pos:a.root.position.clone()}));
 const {scene,cam}=receiptScene(g,q.s);assert.deepEqual(scene.userData.foundIds,q.s.audience.filter(a=>a.found).map(a=>a.id));assert.equal(scene.userData.portraitPeople.length,q.s.found+2);scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();for(const model of scene.userData.portraitPeople){const bb=new T.Box3().setFromObject(model), min=bb.min,max=bb.max;for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){const p=new T.Vector3(x,y,z).project(cam);assert.ok(Math.abs(p.x)<1.03&&Math.abs(p.y)<1.03,`portrait crop seed ${seed}: ${p.x} ${p.y}`)}}for(const item of original){assert.equal(item.root.parent,item.parent);assert.ok(item.root.position.equals(item.pos))}}
for(const ending of ['time','knockout']){const q=createGame({seed:7});q.s.ending=ending;const {scene,cam}=receiptScene(g,q.s);scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);for(const model of scene.userData.portraitPeople){const p=new T.Box3().setFromObject(model).getCenter(new T.Vector3()).project(cam);assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1)}}
console.log('PASS three ending portraits, exact found audience IDs and fully framed happy actors; gameplay scene and actor positions untouched');
// The mascot holds a real theater chair on its hand bone; the prop and camera reset.
const mg=createGame({seed:19});mg.introDone();g.startNew();const mn=mg.s.npcs.find(n=>n.key==='mascot');Object.assign(mg.s.player,{x:mn.x,z:mn.z+1,yaw:0,pitch:-.4,eye:1.81});
mg.interact();mg.choose('mascotAttack');for(const e of mg.drain())g.event(e);g.update(mg.s,.025,9.8);assert.equal(g.mascotChair.visible,true);assert.equal(g.mascotChair.parent,g.npcs.mascot.hand('R'));assert.ok(g.mascotChair.children[0].isGroup);const bb=new T.Box3().setFromObject(g.mascotChair);assert.ok(bb.getSize(new T.Vector3()).length()>.35);assert.ok(bb.getSize(new T.Vector3()).length()<2.5);
mg.s.mascot.phase='windup';mg.s.mascot.at=mg.s.now+.21;g.event({type:'mascotSwing',duration:.42});g.update(mg.s,.025,9.8);assert.ok(g.mascotChair.rotation.x<0);g.event({type:'mascotHurt',hits:1});assert.ok(g.shake>.1);
mg.s.mascot.phase='question';mg.s.overlay={kind:'奶蛙'};g.update(mg.s,.025,9.8);assert.equal(g.mascotChair.visible,false);assert.equal(g.cam.fov,48);g.startNew();assert.equal(g.mascotChair.visible,false);
console.log('PASS mascot rigged chair prop, swing, impact and dialogue camera/reset');

// Every shoulder remains inside both the sleeve and the torso when the
// original wave/clap/flail rotations are applied. Check actual mesh geometry,
 // not just the bounding boxes which previously allowed detached sleeves.
const ray=new T.Raycaster(),rayDirection=new T.Vector3(.317,.481,.817).normalize();
function encloses(mesh,point){
 const material=mesh.material,oldSide=material.side;material.side=T.DoubleSide;
 try{ray.set(point,rayDirection);const ds=ray.intersectObject(mesh,false).map(h=>h.distance).filter(d=>d>1e-5).sort((a,b)=>a-b);return ds.filter((d,i)=>!i||d-ds[i-1]>1e-5).length%2===1}
 finally{material.side=oldSide}
}
for(let i=0;i<g.aud.length;i++){
 const visual=g.aud[i];for(const [side,arm] of visual.arms.entries()){
  const old=arm.rotation.clone(),sign=side?1:-1;
  for(const [rx,rz] of [[0,0],[-.42,sign*2.18],[-1.25,sign*.44],[-.65,sign*1.63]]){
   arm.rotation.set(rx,0,rz);visual.pivot.updateWorldMatrix(true,true);const joint=arm.getWorldPosition(new T.Vector3());
   assert.ok(visual.body.children.filter(m=>m.isMesh).some(m=>encloses(m,joint)),`torso joint detached: ${i}/${side}/${rz}`);
   assert.ok(arm.children.filter(m=>m.isMesh).some(m=>encloses(m,joint)),`sleeve joint detached: ${i}/${side}/${rz}`);
  }
  arm.rotation.copy(old);
 }
}
console.log('PASS all 70 audience shoulders remain inside torso and sleeve during rest, wave, applause and flail');

// Existing souls are visible during gameplay, but never obscure the hidden
// ending during gathering, dancing or ascent; no score or positions change.
g.startNew();const finale=createGame({seed:73});finale.introDone();
finale.s.now=10;for(const a of finale.s.audience){if(a.genuine)a.found=true;else Object.assign(a,{state:'soul',soulStart:1})}
finale.s.found=finale.s.genuineCount;g.update(finale.s,0,9.8);
assert.equal(g.souls.filter(o=>o?.visible).length,finale.s.total);
const soulPositions=g.souls.map(o=>o?.position.clone()),finalState=JSON.stringify(finale.s.audience);
finale.s.mode='happy';for(const time of [0,.4,1,2.5,4,8,12]){
 g.update(finale.s,0,9.8,null,time);assert.equal(g.souls.filter(o=>o?.visible).length,0);assert.equal(g.happyActors.length,finale.s.genuineCount+1);
}
assert.equal(JSON.stringify(finale.s.audience),finalState);for(let i=0;i<soulPositions.length;i++)if(soulPositions[i])assert.ok(g.souls[i].position.equals(soulPositions[i]));
assert.ok(g.hearts.some(o=>o.visible));g.startNew();
console.log('PASS gameplay souls unchanged; stage gathering and ascent clear of all souls with original cast and hearts');
// Sincere reactions have visibly distinct poses; the stage and stumble use the same model.
const cg=createGame({seed:14});cg.introDone();cg.s.panic=true;g.startNew();const ca=cg.s.audience.find(a=>a.genuine),cv=g.aud[ca.id];cg.s.now=3;
Object.assign(ca,{reaction:'A',state:'sit',speed:0});g.update(cg.s,.025,9.8);assert.equal(cv.legs.visible,true);assert.equal(cv.standing.visible,false);
Object.assign(ca,{reaction:'B',state:'flee',standAt:1,speed:0});Object.assign(cg.s.player,{x:ca.x,z:ca.z+1,yaw:0});g.update(cg.s,.025,9.8);assert.equal(cv.standing.visible,true);assert.ok(cv.arms[1].rotation.z>1.5);
ca.reaction='C';g.update(cg.s,.025,9.8);assert.ok(cv.arms.every(a=>a.rotation.x<-1));
const cr=cg.s.audience.find(a=>!a.genuine),rv=g.aud[cr.id];Object.assign(cr,{state:'flee',standAt:1,speed:0,x:0,z:5.5,action:'stumble',actionAt:2.75,actionUntil:3.25});g.update(cg.s,.025,9.8);assert.ok(rv.pivot.rotation.x>.5);assert.ok(rv.pivot.position.y>0&&rv.pivot.position.y<.43);
cg.s.now=4;g.update(cg.s,.025,9.8);assert.equal(rv.pivot.rotation.x,0);assert.ok(Math.abs(rv.pivot.position.y-.43)<.001);
console.log('PASS seated sincere, friendly wave, applause, comic stumble and stage footing');

const talk=createGame({seed:22});talk.introDone();g.startNew();const q=talk.s;
const freshRegion={left:-.94,right:-.08,bottom:-.92,top:.92};
const topRegion={left:-.9,right:.9,bottom:.14,top:.94};
const projectBounds=(box,root,region)=>{root.updateWorldMatrix(true,true);g.cam.updateMatrixWorld(true);for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new T.Vector3(x,y,z).applyMatrix4(root.matrixWorld).project(g.cam);assert.ok(p.x>=region.left-.001&&p.x<=region.right+.001&&p.y>=region.bottom-.001&&p.y<=region.top+.001,JSON.stringify({p,region}))}};
const assertCloseup=(dc,region,kind)=>{
 const {box}=dc.cache,root=dc.currentRoot,pts=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])pts.push(new T.Vector3(x,y,z).applyMatrix4(root.matrixWorld).project(g.cam));
 const headSpan=Math.max(...pts.map(p=>p.y))-Math.min(...pts.map(p=>p.y));
 const feet=new T.Vector3(0,0,0).applyMatrix4(root.matrixWorld).project(g.cam);
 assert.ok(headSpan>=.42*(region.top-region.bottom),`head too small: ${kind} ${headSpan}`);
 assert.ok(feet.y<region.bottom,`full body visible: ${kind} ${feet.y}`);
};
for(const [aspect,region] of [[2.05,freshRegion],[.56,topRegion]]){
 g.cam.aspect=aspect;g.dialogueRegion=region;
 for(const kind of ['奶蛙','同行','场务','真心笑的观众']){
  q.mode='play';let person=kind==='真心笑的观众'?q.audience.find(a=>a.genuine):q.npcs.find(n=>n.key===({'奶蛙':'mascot','同行':'peer','场务':'staff'})[kind]);Object.assign(person,{x:1.12,z:-1.10});
  // A chair and a wall-sized obstacle in the usual camera path.
  Object.assign(q.chairs[0],{x:1.12,z:-.45,state:'still',y:0,rx:0,rz:0});
  q.overlay={kind,...(kind==='真心笑的观众'?{id:person.id}:{})};g.update(q,0,9.8);const dc=g.dialogueCamera;
  assert.ok(dc.currentRoot&&dc.currentRoot.visible);projectBounds(dc.cache.box,dc.currentRoot,region);assertCloseup(dc,region,kind);
  assert.equal(q.chairs[0].state,'still');assert.equal(q.chairs[0].x,1.12);
  q.overlay=null;g.update(q,0,9.8);assert.equal(g.chairs[0].pivot.visible,true);assert.equal(dc.currentRoot,null);
 }
}
g.dialogueRegion=freshRegion;g.cam.aspect=2.05;
for(const mode of ['peer','staff']){q.mode=mode;q.arena={enemy:{x:4.1,z:4.9,yaw:0,speed:0},weapon:'sign'};q.overlay={kind:mode==='peer'?'同行':'场务',peerPlea:mode==='peer'};g.update(q,0,9.8);const dc=g.dialogueCamera;assert.equal(dc.currentRoot,g.actors[mode].root);projectBounds(dc.cache.box,dc.currentRoot,freshRegion);assertCloseup(dc,freshRegion,mode)}
// Simulate a crowded scene with an unavoidable foreground layer; verify safety
// pass draws only speaker geometry and restores all renderer/layer state.
const dc=g.dialogueCamera,root=dc.currentRoot,oldMask=g.cam.layers.mask;let draws=[],clears=0;
g.renderer={autoClear:true,render(scene,cam){draws.push({mask:cam.layers.mask,bg:scene.background})},clearDepth(){clears++}};
dc.render();assert.equal(draws.length,2);assert.equal(draws[1].mask,1<<7);assert.equal(draws[1].bg,null);assert.equal(clears,1);assert.equal(g.cam.layers.mask,oldMask);assert.equal(g.renderer.autoClear,true);
root.traverse(n=>{if(n.isMesh)assert.equal(n.layers.mask&1<<7,0)});
q.overlay=null;q.mode='play';g.update(q,0,9.8);assert.equal(dc.currentRoot,null);assert.equal(g.chairs[0].pivot.visible,true);
console.log('PASS all four speaker types in landscape and portrait, arena edge dialogues, stable physics and obstruction safety pass');

// An unavoidable wraparound prop must be temporarily hidden, not moved.
q.mode='play';const mn2=q.npcs.find(n=>n.key==='mascot');Object.assign(mn2,{x:0,z:0});g.dialogueRegion=freshRegion;g.cam.aspect=2;
q.overlay={kind:'奶蛙'};g.update(q,0,9.8);const closeup=g.dialogueCamera.cache;
const shell=new T.Mesh(new T.SphereGeometry(closeup.distance*.65,18,12),new T.MeshBasicMaterial({side:T.DoubleSide}));shell.position.copy(closeup.center);g.room.add(shell);q.overlay={kind:'奶蛙'};
g.update(q,0,9.8);assert.ok(g.dialogueCamera.cache.blockers.includes(shell),'must identify surrounding prop');assert.equal(shell.visible,false);const shellPosition=shell.position.clone();
g.update(q,0,9.8);assert.equal(shell.visible,false);assert.ok(shell.position.equals(shellPosition));q.overlay=null;g.update(q,0,9.8);assert.equal(shell.visible,true);assert.ok(shell.position.equals(shellPosition));g.room.remove(shell);shell.geometry.dispose();shell.material.dispose();
console.log('PASS completely blocked camera hides prop during dialogue only; visibility and position restored');
