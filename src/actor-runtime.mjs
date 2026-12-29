// Independent V2 actor controller: original character files, no old-game changes.
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
export function createActor(gltf,{height,initial='Idle'}={}){
 const root=new THREE.Group(), model=clone(gltf.scene);root.add(model);
 const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
 // scale on the model under the game-space node; the game controls root movement.
 if(height&&size.y>0){const s=height/size.y;model.scale.multiplyScalar(s);model.position.y-=bounds.min.y*s;}
 const mixer=new THREE.AnimationMixer(model), clips=new Map(gltf.animations.map(c=>[c.name,c])),actions=new Map();
 let current=null,seq=0,after=null,oneShot=false;
 const getClip=(name)=>{if(!clips.has(name))return null;if(!actions.has(name))actions.set(name,mixer.clipAction(clips.get(name)));return actions.get(name)};
 const play=(name,{fade=.15,once=false,returnTo='Idle',restart=false,rate=1,duration=null}={})=>{
  const next=getClip(name);if(!next)return false;
  if(current===next&&!restart&&!once)return true;
  const prev=current;seq++;after=once?returnTo:null;oneShot=once;
  next.reset();next.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);next.clampWhenFinished=once;next.enabled=true;next.setEffectiveWeight(1);next.setEffectiveTimeScale(duration?next.getClip().duration/duration:rate);next.play();
  if(prev&&prev!==next&&fade>0)next.crossFadeFrom(prev,fade,false);else if(prev&&prev!==next)prev.stop();
  current=next;return true;
 };
 mixer.addEventListener('finished',e=>{if(e.action===current&&after){const dest=after;after=null;play(dest,{fade:.12})}});
 const update=dt=>mixer.update(Math.max(0,Math.min(dt,.1)));
 const hand=(side='R')=>model.getObjectByName('hand'+side)||model.getObjectByName('hand.'+side);
 const attach=(prop,side='R',offset=[0,0,0],orientation=[0,0,0])=>{let joint=hand(side);if(!joint)throw new Error('Hand bone missing: '+side);joint.add(prop);prop.position.fromArray(offset);prop.rotation.fromArray([...orientation,'XYZ']);return prop};
 play(initial,{fade:0});return {root,model,mixer,play,update,attach,hand,clips:[...clips.keys()],get active(){return current?.getClip().name},get isOneShot(){return oneShot}};
}
