import assert from 'node:assert/strict';
import {viewportBox,viewportChanged,pointerScale,ownsPointer,needsRotation} from '../src/viewport.mjs';
const normal=viewportBox({width:844,height:390,scale:1,offsetLeft:0,offsetTop:0},844,390);
assert.deepEqual(normal,{width:844,height:390,left:0,top:0,scale:1,portrait:false});
for(const scale of [1.25,1.5,2,3,4]){
 const z=viewportBox({width:844/scale,height:390/scale,scale,offsetLeft:80,offsetTop:20},844,390);
 assert.equal(z.width,844);assert.equal(z.height,390);assert.equal(z.portrait,false);assert.equal(z.left,80);assert.equal(z.top,20);assert.ok(viewportChanged(normal,z));assert.ok(Math.abs(pointerScale(120/scale,120)-scale)<1e-8);
}
assert.equal(viewportBox({width:390,height:844,scale:1},390,844).portrait,true);
assert.equal(viewportBox(null,844,390).width,844);assert.equal(viewportChanged(normal,{...normal,left:.2}),false);
assert.equal(ownsPointer(4,4),true);assert.equal(ownsPointer(4,9),false);assert.equal(ownsPointer(null,4),false);assert.equal(ownsPointer(undefined,4),false);
console.log('PASS zoom 1.25–4x, viewport offsets, landscape/portrait, coordinate compensation, pointer ownership');

const portrait=viewportBox(null,390,844);
for(const info of [{userAgent:'Mozilla Windows NT',platform:'Win32',touchPoints:10},{userAgent:'Mozilla Macintosh',platform:'MacIntel',touchPoints:0},{}])assert.equal(needsRotation(portrait,info),false);
for(const info of [{userAgent:'iPhone'},{userAgent:'Android'},{userAgent:'iPad'},{mobileHint:true},{userAgent:'Macintosh',platform:'MacIntel',touchPoints:5}]){assert.equal(needsRotation(portrait,info),true);assert.equal(needsRotation(normal,info),false)}
console.log('PASS handheld-only rotation, narrow desktop windows, desktop touchscreens and iPad desktop UA');
