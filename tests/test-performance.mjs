import assert from 'node:assert/strict';
import {audienceExpression,soulPose,happyTimeline,HAPPY_DURATION} from '../src/performance.mjs';
let a={id:1,phase:.7,genuine:true,found:false,state:'sit',x:2,z:-3,soulStart:4},s={mode:'intro',now:0,introElapsed:0};
assert.equal(audienceExpression(a,s,false).deadpan,true);
s.mode='play';assert.equal(audienceExpression(a,s,true).laughing,true);
a.state='flee';a.speed=2;a.standAt=0;assert.equal(audienceExpression(a,s,true).shocked,true);
s.now=2;a.speed=0;assert.equal(audienceExpression(a,s,true).laughing,true);
assert.equal(soulPose(a,4).visible,false);assert.equal(soulPose(a,5).visible,true);
let positions=new Set();for(let t=6;t<60;t+=.2){let p=soulPose(a,t);assert.ok(Math.abs(p.x)<=5.35&&Math.abs(p.z)<=7.05&&p.y>2&&p.y<3.4);positions.add(p.x.toFixed(2)+p.z.toFixed(2))}assert.ok(positions.size>200);
assert.equal(happyTimeline(0).gather,0);assert.equal(happyTimeline(3).gather,1);assert.equal(happyTimeline(4).up,0);assert.ok(happyTimeline(9).up>4&&happyTimeline(9).text);assert.equal(happyTimeline(HAPPY_DURATION).receipt,true);console.log('PASS expression reveal, movement, soul bounds and finale timeline');
const {happyCameraPose,happyHeartPose}=await import('../src/performance.mjs');const {receiptData}=await import('../src/receipt-data.mjs');const early=happyCameraPose(0,happyTimeline(0));assert.ok(early.z<5.4);assert.ok(early.y>4);assert.equal(happyHeartPose(2,0,happyTimeline(2)).visible,false);assert.equal(happyHeartPose(2.3,5,happyTimeline(2.3)).visible,false);assert.equal(happyHeartPose(9,17,happyTimeline(9)).visible,true);const ticket=receiptData({total:32,maxScore:57,score:42,forced:17,found:2,genuineCount:3,staffWins:1,peerDone:true,ending:'time'});assert.equal(ticket.score,'42 / 57');assert.equal(ticket.rows[4][1],'1 次 · +15');assert.equal(receiptData({total:32,maxScore:57,score:0,found:3,genuineCount:3,ending:'happy'}).rank,'Happily Ever After');console.log('PASS original camera orientation, staggered heart spiral and receipt result data');
const {introPhase,introCrow,introBigGuy,INTRO_DURATION,dialogueSubject}=await import('../src/performance.mjs');assert.deepEqual([0,2,5,6.2,7.3,8.4,9.8].map(introPhase),['opening','crow','closeup','peer','reaction','launch','play']);assert.equal(INTRO_DURATION,9.8);assert.equal(introCrow(3).visible,true);assert.equal(introCrow(5).visible,false);assert.equal(introBigGuy({audience:[{genuine:false},null,null,null,{genuine:true}]}),0);assert.deepEqual(dialogueSubject({mode:'staff',overlay:{kind:'场务'}}),{key:'staff',arena:true});assert.equal(dialogueSubject({overlay:null}),null);console.log('PASS opening timing, front-row big guy and dialogue subject resolution');
const {weaponPose}=await import('../src/performance.mjs');
const start=weaponPose('stand',0),wind=weaponPose('stand',.13),strike=weaponPose('stand',.24),follow=weaponPose('stand',.34),rest=weaponPose('stand',.6);
assert.ok(wind.x>start.x&&strike.x<0&&follow.x<-.5);assert.ok(strike.rz>1.4&&strike.trail>.9);assert.ok(Object.keys(start).every(k=>Math.abs(rest[k]-start[k])<1e-9));assert.equal(weaponPose('mic',.115).trail,0);console.log('PASS distinct horizontal stand swing with full recovery and transient trail');

const {limitName,playerName,characters}=await import('../src/player-names.mjs');
assert.equal(limitName('中文abcdef123456789'),'中文abcdef12');
assert.equal(limitName('こんにちは世界你好😊x'),'こんにちは世界你好😊');
assert.equal(characters('é𠮷👨‍👩‍👧‍👦').length,3);
assert.equal(playerName('  ','同行'),'同行');
const named=receiptData({total:32,maxScore:57,score:42,forced:17,found:2,genuineCount:3,staffWins:2,peerDone:true,peerHitsTotal:126,ending:'time'},{peerName:'小王',staffName:'老李'});
assert.deepEqual(named.rows.slice(2),[['命中小王次数','126 次'],['和小王改稿积分','+10'],['老李','2 次 · +30']]);
assert.deepEqual(ticket.rows.slice(2),[['命中同行次数','0 次'],['和同行改稿积分','+10'],['场务','1 次 · +15']]);console.log('PASS Unicode 10-character names and personalized receipt rows');

// The ticket canvas shares the same rows and can wrap multilingual names
// without overlap at the 1000px export size (mock font metrics).
const {receiptCanvas}=await import('../src/receipt-layout.mjs');
let draws=[];const ctx={font:'31px sans-serif',measureText(text){const n=+this.font.match(/(\d+)px/)[1];return {width:characters(text).reduce((w,ch)=>w+(/[\x00-\x7f]/.test(ch)?n*.60:n),0)}},fillText(text,x,y){draws.push({text,x,y,align:this.textAlign,width:this.measureText(text).width})}};
for(const method of ['beginPath','moveTo','quadraticCurveTo','lineTo','closePath','fill','save','clip','fillRect','restore','stroke','setLineDash','drawImage'])ctx[method]=()=>{};
globalThis.document={createElement(){return {width:0,height:0,getContext:()=>ctx}}};
const longTicket=receiptData({total:32,maxScore:57,score:42,forced:17,found:2,genuineCount:3,staffWins:99,peerDone:true,peerHitsTotal:123456,ending:'time'},{peerName:'名字真的很长十个字符',staffName:'𠮷𠮷𠮷𠮷𠮷𠮷𠮷𠮷𠮷𠮷'});
const canvas=receiptCanvas(longTicket,null);assert.equal(canvas.width,1000);
for(const d of draws){assert.ok(d.y>=0&&d.y<canvas.height);if(d.align==='left')assert.ok(d.x+d.width<=924);else if(d.align==='right')assert.ok(d.x-d.width>=76)}
for(const left of draws.filter(x=>x.align==='left'))for(const right of draws.filter(x=>x.align==='right'&&Math.abs(x.y-left.y)<1))assert.ok(left.x+left.width+20<right.x-right.width);
const value=draws.find(d=>d.text==='123456 次');assert.ok(value&&value.align==='right');delete globalThis.document;console.log('PASS downloaded receipt includes count and long multilingual labels without overlap');


// Every original top illustration is bundled byte-for-byte and is drawn
// above the ending title on the exported ticket without a network request.
const {readFile}=await import('node:fs/promises');
const {loadReceiptArt}=await import('../src/receipt-layout.mjs');
const {receiptImages}=await import('../src/receipt-images.mjs');
let requests=[],artDraws=[];
globalThis.Image=class {set src(v){requests.push(v);this.naturalWidth=652;this.naturalHeight=464;queueMicrotask(()=>this.onload())}};
globalThis.document={createElement(){return {width:0,height:0,getContext:()=>ctx}}};
ctx.drawImage=(...args)=>artDraws.push(args);
for(const kind of ['happy','time','knockout']){
 const original=await readFile(new URL('../web/assets/receipt-'+kind+'.webp',import.meta.url));
 assert.ok(Buffer.from(receiptImages[kind].split(',')[1],'base64').equals(original));
 requests=[];artDraws=[];draws=[];
 const art=await loadReceiptArt(kind);assert.deepEqual(requests,[receiptImages[kind]]);
 const d=receiptData({total:32,maxScore:57,score:42,forced:17,found:2,genuineCount:3,staffWins:1,peerDone:true,ending:kind});
 const cv=receiptCanvas(d,art);assert.equal(artDraws.length,1);assert.equal(artDraws[0][0],art);assert.equal(artDraws[0][2],240);assert.ok(artDraws[0][4]>0);
 assert.ok(draws.find(x=>x.text===d.ending).y>240+artDraws[0][4]);assert.ok(cv.height>0);
}
// If the browser rejects a data URL, use the existing original image URL.
requests=[];globalThis.Image=class {set src(v){requests.push(v);queueMicrotask(()=>{if(v.startsWith('data:'))this.onerror();else{this.naturalWidth=652;this.naturalHeight=464;this.onload()}})}};
assert.ok(await loadReceiptArt('happy'));assert.deepEqual(requests,[receiptImages.happy,'./assets/receipt-happy.webp']);
// A local illustrated canvas can also be used as an emergency backup, not a blank space.
artDraws=[];receiptCanvas(longTicket,{width:1200,height:800});assert.equal(artDraws.length,1);assert.ok(artDraws[0][4]>0);
delete globalThis.document;delete globalThis.Image;
console.log('PASS exact three original receipt illustrations embedded, drawn at original top position, and backup paths');
