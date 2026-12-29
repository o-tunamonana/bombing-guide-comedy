import * as T from 'three';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const corners=box=>[box.min.x,box.max.x].flatMap(x=>[box.min.y,box.max.y].flatMap(y=>[box.min.z,box.max.z].map(z=>v(x,y,z))));
const meshBox=(mesh,precise=false)=>{
 if(mesh.isSkinnedMesh){if(precise){mesh.skeleton?.update();mesh.computeBoundingBox()}else if(!mesh.boundingBox)mesh.computeBoundingBox();return mesh.boundingBox}
 if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();return mesh.geometry.boundingBox;
};
// Frame the clay face instead of the full body. Audience heads are separate
// groups; the rigged NPCs use the vertices attached to their head bone.
function headBounds(root,visual,kind){
 root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert(),bounds=new T.Box3(),point=v();
 if(visual?.head){visual.head.traverseVisible(node=>{if(!node.isMesh)return;const box=meshBox(node,true);if(box&&!box.isEmpty())bounds.union(box.clone().applyMatrix4(inverse.clone().multiply(node.matrixWorld)))})}
 else root.traverseVisible(mesh=>{
  if(!mesh.isSkinnedMesh)return;const head=mesh.skeleton.bones.findIndex(b=>b.name.toLowerCase()==='head');if(head<0)return;
  const index=mesh.geometry.attributes.skinIndex,weight=mesh.geometry.attributes.skinWeight,position=mesh.geometry.attributes.position;
  if(!index||!weight||!position)return;mesh.skeleton.update();
  const matrix=inverse.clone().multiply(mesh.matrixWorld);
  for(let i=0;i<position.count;i++){let influence=0;for(let j=0;j<4;j++)if(index.getComponent(i,j)===head)influence+=weight.getComponent(i,j);if(influence>.5)bounds.expandByPoint(mesh.getVertexPosition(i,point).applyMatrix4(matrix))}
 });
 if(bounds.isEmpty()){const y=kind==='mascot'?1.03:1.48;return new T.Box3(v(-.34,y-.32,-.30),v(.34,y+.32,.30))}
 return bounds;
}
function regionFor(r,aspect){
 const fallback=aspect<1?{left:-.9,right:.9,bottom:.10,top:.94}:{left:-.94,right:-.06,bottom:-.92,top:.92};
 if(!r||![r.left,r.right,r.bottom,r.top].every(Number.isFinite))return fallback;
 return r.right-r.left>.25&&r.top-r.bottom>.25?r:fallback;
}
function projectShift(cam,region){
 cam.updateProjectionMatrix();cam.projectionMatrix.elements[8]=-(region.left+region.right)/2;cam.projectionMatrix.elements[9]=-(region.bottom+region.top)/2;
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld(true);
}
function pose(cam,root,box,angle,region){
 root.rotation.set(0,angle,0);root.updateWorldMatrix(true,true);
 const center=box.getCenter(v()).applyMatrix4(root.matrixWorld),points=corners(box).map(p=>p.applyMatrix4(root.matrixWorld));
 const direction=v(Math.sin(angle),.06,Math.cos(angle)).normalize();
 cam.fov=48;
 // Fit the head close-up into the real panel-free rectangle. Use the
 // same projection on the final render so portrait/narrow screens also fit.
 const mx=(region.right-region.left)*.09,my=(region.top-region.bottom)*.09;
 const ok=()=>points.every(p=>{let q=p.clone().project(cam);return q.x>=region.left+mx&&q.x<=region.right-mx&&q.y>=region.bottom+my&&q.y<=region.top-my&&q.z<1&&q.z>-1});
 let low=.35,high=2;
 const place=d=>{cam.position.copy(center).addScaledVector(direction,d);cam.lookAt(center);projectShift(cam,region)};
 place(high);while(!ok()&&high<100){high*=1.5;place(high)}
 for(let i=0;i<15;i++){const mid=(low+high)/2;place(mid);if(ok())high=mid;else low=mid}
 const distance=high*1.07;place(distance);return {center,points,distance,position:cam.position.clone(),quaternion:cam.quaternion.clone()};
}
function collectObstacles(graphic,root,world){
 const entries=[];
 function entry(object,owner=object){if(!object.visible||object===root)return;object.traverseVisible(mesh=>{if(!mesh.isMesh)return;const b=meshBox(mesh);if(!b||b.isEmpty())return;entries.push({owner,mesh,box:b.clone().applyMatrix4(mesh.matrixWorld)})})}
 // Movable items are hidden as a group; baked scenery is split by mesh, so a
 // single wall never hides the entire theatre.
 for(const child of world.children){if(child===root||!child.visible)continue;if(child===graphic.source?.['theater-study']?.scene){child.traverseVisible(o=>{if(o.isMesh)entry(o)})}else entry(child)}
 return entries;
}
function blockersAt(cam,root,box,entries){
 const ray=new T.Raycaster(),blocked=new Set(),tmp=v();
 const min=box.min,max=box.max,front=max.z;
 // Face and head-outline probes. Exact geometry tests follow a
 // bounding-box rejection so a large baked set does not cause false occlusion.
 for(const fx of [.12,.5,.88])for(const fy of [.12,.38,.65,.86]){
  const p=v(T.MathUtils.lerp(min.x,max.x,fx),T.MathUtils.lerp(min.y,max.y,fy),front).applyMatrix4(root.matrixWorld);
  const distance=cam.position.distanceTo(p);if(distance<.07)continue;
  ray.set(cam.position,p.clone().sub(cam.position).normalize());ray.near=.035;ray.far=Math.max(.035,distance-.015);
  for(const item of entries){if(blocked.has(item.owner))continue;const hit=ray.ray.intersectBox(item.box,tmp);if(!hit||hit.distanceTo(cam.position)>ray.far)continue;
   if(ray.intersectObject(item.mesh,false).length)blocked.add(item.owner)
  }
 }
 return [...blocked];
}

export class DialogueCamera{
 constructor(graphic){this.g=graphic;this.cache=null;this.restoreState=[];this.currentRoot=null}
 restore(){
  for(let i=this.restoreState.length-1;i>=0;i--)this.restoreState[i]();this.restoreState=[];
  if(this.currentRoot){this.g.cam.updateProjectionMatrix();this.currentRoot=null}
 }
 reset(){this.restore();this.cache=null}
 hide(object){if(!object||!object.visible)return;const was=object.visible;this.restoreState.push(()=>object.visible=was);object.visible=false}
 apply(s,subject,regionValue){
  const g=this.g,cam=g.cam,audience=subject.key==='audience',actor=audience?null:(subject.arena?g.actors:g.npcs)[subject.key],visual=audience?g.aud[subject.id]:null;
  const root=visual?.pivot??actor?.root;if(!root)return;
  const oldRotation=root.rotation.clone(),oldVisible=root.visible;this.restoreState.push(()=>{root.rotation.copy(oldRotation);root.visible=oldVisible});root.visible=true;root.rotation.set(0,0,0);
  if(visual){const rot=visual.head.rotation.clone();this.restoreState.push(()=>visual.head.rotation.copy(rot));visual.head.rotation.set(0,0,0)}
  // Props can be physically attached to a hand; they are set aside for the
  // portrait only, not removed from the physics state.
  if(subject.key==='mascot')this.hide(g.mascotChair);
  if(subject.key==='staff'){this.hide(g.sign);this.hide(g.curtain)}
  const region=regionFor(regionValue,cam.aspect),signature=[cam.aspect,...Object.values(region)].map(n=>n.toFixed(3)).join('/');
  const world=subject.arena?g.arena:g.room;
  if(this.cache?.overlay!==s.overlay||this.cache?.root!==root||this.cache?.signature!==signature){
   g.scene.updateMatrixWorld(true);
   const box=headBounds(root,visual,subject.key),entries=collectObstacles(g,root,world);
   const origin=root.getWorldPosition(v()),base=origin.z>5.9?Math.PI:0;
   let best=null;for(const delta of [0,.58,-.58,1.15,-1.15,1.75,-1.75,Math.PI]){
    const angle=base+delta,result=pose(cam,root,box,angle,region);
    const outside=subject.arena?(Math.abs(result.position.x)>5.08||Math.abs(result.position.z)>6.05):(Math.abs(result.position.x)>6.1||result.position.z>7.75||result.position.z< -7.95);
    const blockers=blockersAt(cam,root,box,entries);
    const cost=(outside?100:0)+blockers.length*10+Math.abs(delta)*.3;
    if(!best||cost<best.cost)best={angle,cost,blockers,...result};
    if(cost===0)break;
   }
   this.cache={overlay:s.overlay,root,signature,box,...best};
  }
  const chosen=this.cache;root.rotation.set(0,chosen.angle,0);root.updateWorldMatrix(true,true);
  cam.position.copy(chosen.position);cam.quaternion.copy(chosen.quaternion);cam.fov=48;projectShift(cam,region);
  chosen.blockers.forEach(o=>this.hide(o));this.currentRoot=root;
 }
 // Final depth-isolated speaker pass is a guarantee even if an animated or
 // very thin prop slipped between ray samples. It retains correct self-depth,
 // original material/lighting and the live pose. No scene transforms change.
 render(){
  const g=this.g,r=g.renderer,root=this.currentRoot,cam=g.cam;
  r.render(g.scene,cam);
  if(!root||typeof r.clearDepth!=='function')return;
  const layer=7,mask=cam.layers.mask,auto=r.autoClear,background=g.scene.background,original=[];
  root.traverseVisible(o=>{if(o.isMesh){original.push([o,o.layers.mask]);o.layers.enable(layer)}});
  g.scene.traverseVisible(o=>{if(o.isLight){original.push([o,o.layers.mask]);o.layers.enable(layer)}});
  try{cam.layers.set(layer);r.autoClear=false;g.scene.background=null;r.clearDepth();r.render(g.scene,cam)}
  finally{g.scene.background=background;r.autoClear=auto;cam.layers.mask=mask;for(const [o,m] of original)o.layers.mask=m}
 }
}
