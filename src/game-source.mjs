import {viewportBox,viewportChanged,pointerScale,ownsPointer} from './viewport.mjs';
import {receiptData} from './receipt-data.mjs';
import {createGame} from './core.mjs';
import {Graphic} from './render.mjs';
import {happyTimeline,HAPPY_DURATION,introPhase,introCrow,INTRO_DURATION,dialogueSubject} from './performance.mjs';
import {assetURL} from './asset-url.mjs';
import {glossary} from './glossary.mjs';
const $=id=>document.getElementById(id), show=(id,v=true)=>$(id).hidden=!v;
let introPart='';let lastChairSound=0;let game=null,graphic=null,weapon='mic',actor='无名演员',peerName='',staffName='',loadToken=0,intro=0,happy=0,last=performance.now(),active=false,loading=false,compatible=false,musicOn=true,feedbackUntil=0,hitFeedbackUntil=0,dialogRef=null,bookFrom='',bookIdx=0,attackDown=false,stick={x:0,y:0},keys=new Set(),pointer=null,lookPointer=null,attackPointer=null;
const music=new Audio(assetURL('chamber-scherzo.mp3'));music.loop=true;music.volume=.22;let ac,crowBuffer,crowLoading,crowSource;
function audioUnlock(){try{ac??=new (window.AudioContext||window.webkitAudioContext)();ac.resume();crowLoading??=fetch(assetURL('crow-call.mp3')).then(r=>{if(!r.ok)throw Error('crow audio unavailable');return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).then(b=>crowBuffer=b).catch(()=>null)}catch{}if(musicOn){music.volume=0;music.play().catch(()=>{})}}
function crowCall(){const token=loadToken;const play=()=>{if(!active||!musicOn||!ac||!crowBuffer||token!==loadToken||introPart!=='crow')return;try{crowSource?.stop()}catch{}const source=ac.createBufferSource(),gain=ac.createGain();source.buffer=crowBuffer;gain.gain.value=.80;source.connect(gain).connect(ac.destination);crowSource=source;source.start(0,Math.max(0,Math.min(crowBuffer.duration-.05,intro-1.9)))};if(crowBuffer)play();else crowLoading?.then(play)}
function stopCrow(){try{crowSource?.stop()}catch{}crowSource=null}
let noiseBuffer=null;
function fx(type){if(!ac||!musicOn)return;let t=ac.currentTime;if(!noiseBuffer){noiseBuffer=ac.createBuffer(1,Math.round(ac.sampleRate*.22),ac.sampleRate);let a=noiseBuffer.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 const hit=type==='hit',chair=type==='chair',swish=type==='swing'||type==='dodge',d=hit?.14:chair?.15:.085;
 const o=ac.createOscillator(),g=ac.createGain();o.type=hit||chair?'triangle':'sine';o.frequency.setValueAtTime(hit?165:chair?103:type==='miss'?380:280,t);o.frequency.exponentialRampToValueAtTime(hit?51:chair?39:95,t+d);g.gain.setValueAtTime(hit?.17:chair?.08:.04,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start();o.stop(t+d);
 const n=ac.createBufferSource(),f=ac.createBiquadFilter(),ng=ac.createGain();n.buffer=noiseBuffer;f.type='bandpass';f.frequency.setValueAtTime(hit?680:chair?410:1600,t);f.frequency.exponentialRampToValueAtTime(hit?220:chair?210:420,t+d);f.Q.value=.9;ng.gain.setValueAtTime(hit?.15:chair?.12:swish?.052:.01,t);ng.gain.exponentialRampToValueAtTime(.001,t+d);n.connect(f).connect(ng).connect(ac.destination);n.start(t);n.stop(t+d)}
function syncMusic(){let play=active&&game&&musicOn&&$('rotate').hidden&&!game.s.paused&&!game.s.overlay&&!loading&&game.s.mode!=='end'; if(play){music.volume=game.s.mode==='intro'?0:game.s.mode==='happy'?.12:.22;if(music.paused)music.play().catch(()=>{})}else{music.pause();stopCrow()}}
class MapGraphic{
 constructor(host){this.host=host;this.cv=document.createElement('canvas');host.replaceChildren(this.cv);this.cv.style.cssText='width:100%;height:100%;display:block';this.ctx=this.cv.getContext('2d');this.resize()}
 resize(){const d=Math.min(devicePixelRatio||1,1.4);this.cv.width=Math.max(1,Math.round(this.host.clientWidth*d));this.cv.height=Math.max(1,Math.round(this.host.clientHeight*d))}
 async load(p){p(1)} startNew(){this.impacts=[]} event(e){if(['hit','paperHit','counter'].includes(e.type))(this.impacts??=[]).push({...e,life:.5})} 
 update(s,dt,intro,preview,cinematicTime=0){let c=this.ctx,W=this.cv.width,H=this.cv.height,k=Math.min(W/15.5,H/18.5),X=x=>W/2+x*k,Y=z=>H/2+z*k;if(s.mode==='happy'){let h=happyTimeline(cinematicTime),n=s.found+1;c.fillStyle='#b9dbea';c.fillRect(0,0,W,H);let cx=W/2,cy=H*.58-h.rise*H*.18,r=H*.17;for(let i=0;i<n;i++){let a=i*Math.PI*2/n+h.angle;c.fillStyle=i?'#b97e59':'#573f35';c.beginPath();c.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.55,H*.048,0,Math.PI*2);c.fill()}c.fillStyle='#e5bc4a';c.beginPath();c.arc(cx+r*1.35,cy+Math.sin(cinematicTime*8)*H*.025,H*.05,0,Math.PI*2);c.fill();c.fillStyle='#dd8fa9';c.font=H*.07+'px sans-serif';for(let i=0;i<9;i++){let a=i*2.4+cinematicTime*.5;c.fillText('♥',cx+Math.cos(a)*r*1.6,cy-Math.sin(a)*r*.9-H*.1)}return}let arena=['peer','staff'].includes(s.mode);c.fillStyle='#29231f';c.fillRect(0,0,W,H);c.fillStyle='#a58a70';c.fillRect(X(arena?-5:-6.25),Y(arena?-6:-8.2),(arena?10:12.5)*k,(arena?12:16.2)*k);const dot=(x,z,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(X(x),Y(z),r*k,0,Math.PI*2);c.fill()};if(!arena){c.fillStyle='#8d4638';c.fillRect(X(-6.2),Y(4.17),12.4*k,3.7*k);for(let a of s.chairs){if(a.state==='gone')continue;c.save();c.translate(X(a.x),Y(a.z));c.rotate(a.rz||0);c.fillStyle=a.state==='rest'?'#826859':'#714b3f';c.fillRect(-.4*k,-.4*k,.8*k,.8*k);c.restore()}for(let a of s.audience){if(a.state==='soul'){dot(Math.sin(s.now*.65+a.phase)*5,Math.cos(s.now*.49+a.phase)*6,.23,'#fff8e9');continue}dot(a.x,a.z,.3,a.genuine&&Math.hypot(a.x-s.player.x,a.z-s.player.z)<2.1?'#babc79':'#dbb69c')}for(let n of s.npcs)dot(n.x,n.z,.45,n.key==='mascot'?'#e5bc4a':n.key==='staff'?'#527d79':'#915f7c')}else if(s.arena){dot(s.arena.enemy.x,s.arena.enemy.z,.55,'#8b4a43');for(let b of s.projectiles)dot(b.x,b.z,.15,'#fff');for(let v of preview?.points||[])dot(v.x,v.z,.06,preview.valid?'#d3e3a5':'#fff1bb')}let p=s.player;dot(p.x,p.z,.32,'#f5dd83');c.strokeStyle='#482a21';c.lineWidth=3*devicePixelRatio;c.beginPath();c.moveTo(X(p.x),Y(p.z));c.lineTo(X(p.x-Math.sin(p.yaw)*.8),Y(p.z-Math.cos(p.yaw)*.8));c.stroke();if(s.mode==='intro'&&intro<9.35){c.fillStyle='rgba(20,17,21,'+(.53*(1-Math.max(0,Math.min(1,(intro-8.15)/1.2))))+')';c.fillRect(0,0,W,H)}
 if(Number.isInteger(s.overlay?.id)){let a=s.audience[s.overlay.id];c.fillStyle='#18151b99';c.fillRect(0,0,W,H);dot(a.x,a.z,.65,'#f5d27b');dot(a.x,a.z,.30,'#fff0c5')}
 for(let e of this.impacts??[]){if(e.life<=0)continue;e.life-=dt;let target=e.type==='counter'?s.arena?.enemy:e;if(target){dot(target.x,target.z,.49,'#ffcc63');dot(target.x,target.z,.27,'#fff1b2')}}this.impacts=(this.impacts??[]).filter(e=>e.life>0)}
}
function capture(el,id){try{el.setPointerCapture(id)}catch{}}
function releaseCapture(el,id){if(id==null)return;try{if(el.hasPointerCapture(id))el.releasePointerCapture(id)}catch{}}
function clearInput(){
 const ids=[[$('stick'),pointer],[$('look'),lookPointer?.id],[$('attack'),attackPointer]];
 keys.clear();stick={x:0,y:0};attackDown=false;pointer=null;lookPointer=null;attackPointer=null;
 $('stickHead').style.transform='';$('attack').classList.remove('pressed');game?.cancelCharge();game?.resetVelocity();
 for(const [el,id] of ids)releaseCapture(el,id);
}
const app=$('app'),portraitMedia=matchMedia('(orientation: portrait)');let box=null,viewQueued=false;
function orientation(){viewQueued=false;const next=viewportBox(window.visualViewport,innerWidth,innerHeight),changed=viewportChanged(box,next),sizeChanged=!box||box.width!==next.width||box.height!==next.height;box=next;
 // In a zoomed viewport, reverse the browser scale and place the entire game in the visible area.
 app.style.width=next.width+'px';app.style.height=next.height+'px';app.style.left=next.left+'px';app.style.top=next.top+'px';app.style.transform='scale('+1/next.scale+')';
 app.classList.toggle('portrait-mode',next.portrait);show('rotate',next.portrait);
 if(changed){clearInput();if(sizeChanged)graphic?.resize();last=performance.now();syncMusic()}
}
function queueOrientation(){if(!viewQueued){viewQueued=true;requestAnimationFrame(orientation)}}
addEventListener('resize',queueOrientation);addEventListener('orientationchange',queueOrientation);portraitMedia.addEventListener?.('change',queueOrientation);
window.visualViewport?.addEventListener('resize',queueOrientation);window.visualViewport?.addEventListener('scroll',queueOrientation);
addEventListener('pageshow',()=>{clearInput();queueOrientation()});orientation();
 // Do not let iOS turn simultaneous joystick/attack touches or double taps into Safari zoom.
 for(const type of ['gesturestart','gesturechange','gestureend'])app.addEventListener(type,e=>{if(active&&e.cancelable)e.preventDefault()},{passive:false});
 app.addEventListener('touchmove',e=>{if(inputAllowed()&&e.cancelable)e.preventDefault()},{passive:false});
 app.addEventListener('touchstart',e=>{if(inputAllowed()&&e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
 app.addEventListener('dblclick',e=>{if(active&&e.cancelable)e.preventDefault()},{passive:false});
let chosen=document.querySelectorAll('[data-weapon]');chosen.forEach(b=>b.onclick=()=>{weapon=b.dataset.weapon;chosen.forEach(a=>{a.classList.toggle('selected',a===b);a.setAttribute('aria-pressed',a===b)})});
async function start(){if(loading||box?.portrait)return;clearReceipt();const token=++loadToken;peerName=$('peer').value.trim();staffName=$('staff').value.trim();audioUnlock();loading=true;active=false;show('home',false);show('end',false);show('loading');$('loadFill').style.width='5%';if(!graphic){try{graphic=new Graphic($('world'));await Promise.race([graphic.load(p=>{if(token===loadToken)$('loadFill').style.width=Math.round(p*100)+'%'}),new Promise((_,reject)=>setTimeout(()=>reject(Error('model loading timeout')),45000))]);if(token!==loadToken)return}catch(e){if(token!==loadToken)return;console.error('3D unavailable',e);compatible=true;try{graphic?.renderer?.dispose()}catch{}graphic=new MapGraphic($('world'));await graphic.load(()=>{})}}if(token!==loadToken)return;game=createGame({weapon,difficulty:$('difficulty').value});intro=0;introPart='';happy=0;dialogRef=null;feedbackUntil=0;hitFeedbackUntil=0;clearInput();graphic.startNew();loading=false;active=true;show('loading',false);show('intro');show('compat',compatible);show('ceilingText',false);show('dialog',false);show('crowTrail',false);show('introAside',false);show('pauseScreen',false);show('happyText',false);show('feedback',false);last=performance.now();syncMusic()}
$('start').onclick=()=>start().catch(e=>{console.error(e);loading=false;active=false;show('loading',false);show('home');show('bootError');});
$('cancelLoad').onclick=()=>{++loadToken;loading=false;active=false;try{graphic?.renderer?.dispose()}catch{}graphic=null;$('world').replaceChildren();music.pause();show('loading',false);show('home');};
const controls=['hud','tools','look','controls','aim'];
function feedback(t,cls=''){if(!active)return;let now=performance.now();if(cls==='miss'&&now<hitFeedbackUntil)return;if(cls==='hit')hitFeedbackUntil=now+760;$('feedback').textContent=t;$('feedback').className=cls;show('feedback');feedbackUntil=performance.now()+760}
function event(e){graphic.event(e);if(e.type==='hit')return;const messages={hitBatch:[(e.count===1?'命中！':(e.weapon==='stand'?'横扫 ':'命中 ')+e.count+' 人！')+' +'+e.points,'hit'],miss:['挥空了','miss'],counter:['精准反击！','hit'],paperHit:['稿子命中！','hit'],hurt:['被场务抓到了','miss'],early:['按早了','miss'],late:['晚了一点','miss'],protected:['这个观众刚才笑了！',''],wrong:['换个动作！','miss'],genuine:['真心笑 +1','hit']};if(messages[e.type]){feedback(...messages[e.type]);fx(['hitBatch','counter','paperHit','genuine'].includes(e.type)?'hit':'miss');if(['hitBatch','counter','paperHit'].includes(e.type)){navigator.vibrate?.(30);const r=$('aim').querySelector('.reticle');r.classList.remove('impact');void r.offsetWidth;r.classList.add('impact')}}if(e.type==='swing'||e.type==='throw')fx('swing');if(e.type==='dodge')fx('dodge');if((e.type==='chair'||e.type==='chairLand')&&performance.now()-lastChairSound>90){lastChairSound=performance.now();fx('chair')}if(e.type==='end'){clearInput();happy=0;show('feedback',false);if(e.reason!=='happy')finish();else syncMusic();}}
function updateOverlay(){const s=game.s,o=s.overlay;if(o!==dialogRef){dialogRef=o;show('dialog',!!o);$('dialog').classList.toggle('genuine-dialog',Number.isInteger(o?.id));$('dialog').classList.toggle('has-speaker',!!dialogueSubject(s)&&!compatible);if(o){clearInput();$('speaker').textContent=o.kind==='同行'&&peerName?peerName:o.kind==='场务'&&staffName?staffName:o.kind;$('dialogLine').textContent=o.lines.join('\n');$('choices').replaceChildren(...o.choices.map(choice=>{let b=document.createElement('button');b.textContent=choice.label;b.onclick=()=>{game.choose(choice.id);updateOverlay();syncMusic()};return b}));show('feedback',false);show('timing',false);controls.forEach(id=>show(id,false));show('arenaLabel',false)}syncMusic()}show('pauseScreen',s.paused)}
function frame(now){requestAnimationFrame(frame);let realDt=Math.max(0,(now-last)/1000),dt=Math.min(.05,realDt);last=now;if(!active||!game||!$('rotate').hidden)return;let s=game.s;if(s.mode==='intro'){intro+=Math.min(.25,realDt);const phase=introPhase(intro),crow=introCrow(intro);if(phase!==introPart){introPart=phase;const burst=$('introBurst');burst.classList.toggle('opening-title',phase==='opening');if(phase==='opening')burst.innerHTML='<span class="show-title-red" data-text="（一阵劲爆的">（一阵劲爆的</span><span class="show-title-ivory" data-text="脱口秀）">脱口秀）</span>';else burst.textContent=phase==='reaction'?'没人笑？！':phase==='launch'?'TIGHT 2.5!':'';show('introBurst',['opening','reaction','launch'].includes(phase));show('introAside',phase==='peer');$('introAside').textContent=(peerName||'同行')+'：这个稿子还得练练。';if(phase==='crow')crowCall();else stopCrow();if(phase==='reaction'||phase==='launch')fx('hit')}$('crowTrail').classList.toggle('flat',compatible);show('crowTrail',crow.visible);$('crowTrail').style.left=(-15+crow.progress*130)+'%';show('ceilingText',phase==='launch'&&intro>8.85);if(intro>=INTRO_DURATION){game.introDone();show('intro',false);music.currentTime=0;syncMusic()}}else if(s.mode==='happy'){happy+=Math.min(.25,realDt);show('happyText',happyTimeline(happy).text);if(happy>=HAPPY_DURATION){finish();return}}else if(s.mode!=='end'){let x=stick.x+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),y=stick.y+(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);if(attackDown&&s.mode==='play')game.attack();let sim=Math.min(.45,realDt),n=Math.max(1,Math.ceil(sim/.025));for(let i=0;i<n;i++)game.step(sim/n,{x:Math.max(-1,Math.min(1,x)),y:Math.max(-1,Math.min(1,y))},realDt/n)}
 for(let e of game.drain())event(e);if(!active)return;updateOverlay();const preview=game.paperPreview();const play=['play','peer','staff'].includes(s.mode),visible=play&&!s.paused&&!s.overlay;app.classList.toggle('playing',visible);controls.forEach(id=>show(id,visible));show('arenaLabel',visible&&s.mode!=='play');show('timing',visible&&s.mode==='staff'&&s.arena?.phase==='windup');show('swap',visible&&s.mode==='play');$('weaponLabel').textContent=s.weapon==='mic'?'麦克风':'麦架';$('swap').disabled=!!s.attack||s.cooldown>0;if(visible){$('hpFill').style.width=s.hp+'%';$('hpValue').textContent=s.hp;$('timer').textContent=[Math.floor(Math.ceil(s.clock)/60),Math.ceil(s.clock)%60].map(n=>String(n).padStart(2,'0')).join(':');$('scoreValue').textContent=s.score;$('foundValue').textContent='真心笑 '+s.found;$('talk').disabled=!game.nearby();$('talk').textContent=game.nearby()?.kind==='ending'?'离开':'对话';$('attack').textContent=s.mode==='peer'?(preview?'松手！':'丢稿！'):'怼！';$('arenaLabel').textContent=s.mode==='peer'?'Callback · '+(s.arena?.hits||0)+'/3':'场务 · '+(s.arena?.hits||0)+'/3';if(s.mode==='staff'&&s.arena){$('timingLabel').textContent=s.arena.weapon==='sign'?'小心地滑 · 怼！':'幕布 · 闪避';$('zone').style.left=(s.arena.zone*100)+'%';$('zone').style.width=(s.arena.width*100)+'%';$('cursor').style.left=(game.timing()*100)+'%'}let r=$('aim').querySelector('.reticle');r.classList.toggle('locked',s.mode==='play'&&game.eligible().some(o=>!o.a.genuine)||!!preview?.valid);r.classList.toggle('aiming',!!preview);r.style.setProperty('--power',Math.round((preview?.power||0)*100)+'%');$('dodge').classList.toggle('cooldown',s.now<s.dodgeReadyAt);$('attack').classList.toggle('recovering',s.mode==='play'&&s.cooldown>0)}
 if(now>feedbackUntil)show('feedback',false);if(!s.paused){graphic.update(s,dt,intro,preview,happy);if(s.mode==='intro'&&graphic.crowScreen){const b=graphic.crowScreen;$('crowTrail').style.left=((b.x+1)*50-4)+'%';$('crowTrail').style.top=((1-b.y)*50-2)+'%'}else $('crowTrail').style.top='25%'}
}
requestAnimationFrame(frame);
function inputAllowed(){return active&&game&&!game.s.paused&&!game.s.overlay&&$('rotate').hidden&&['play','peer','staff'].includes(game.s.mode)}
function attackStart(){if(!inputAllowed())return;attackDown=true;game.attack();$('attack').classList.add('pressed')}
function attackEnd(cancel=false){if(attackDown&&game?.s.mode==='peer'){if(cancel)game.cancelCharge();else game.release()}attackDown=false;$('attack').classList.remove('pressed')}
$('attack').addEventListener('pointerdown',e=>{if(!inputAllowed()||attackPointer!==null)return;e.preventDefault();attackPointer=e.pointerId;capture($('attack'),e.pointerId);attackStart()});
function endAttackPointer(e,cancel){if(!ownsPointer(attackPointer,e.pointerId))return;attackPointer=null;attackEnd(cancel);releaseCapture($('attack'),e.pointerId)}
$('attack').addEventListener('pointerup',e=>endAttackPointer(e,false));for(let t of ['pointercancel','lostpointercapture'])$('attack').addEventListener(t,e=>endAttackPointer(e,true));
$('dodge').addEventListener('pointerdown',e=>{if(inputAllowed()){e.preventDefault();game.dodge()}});$('swap').onclick=()=>{if(inputAllowed())game.swapWeapon()};$('talk').onclick=()=>{if(inputAllowed())game.interact()};
function stickMove(e){let el=$('stick'),r=el.getBoundingClientRect(),radius=Math.max(1,r.width*.33),x=(e.clientX-r.left-r.width/2)/radius,y=(r.top+r.height/2-e.clientY)/radius,m=Math.max(1,Math.hypot(x,y)),localRadius=radius*pointerScale(r.width,el.offsetWidth);stick={x:x/m,y:y/m};$('stickHead').style.transform='translate('+stick.x*localRadius+'px,'+(-stick.y*localRadius)+'px)'}
$('stick').addEventListener('pointerdown',e=>{if(!inputAllowed()||pointer!==null)return;e.preventDefault();pointer=e.pointerId;capture($('stick'),pointer);stickMove(e)});$('stick').addEventListener('pointermove',e=>{if(ownsPointer(pointer,e.pointerId)&&inputAllowed())stickMove(e)});
function endStick(e){if(!ownsPointer(pointer,e.pointerId))return;pointer=null;stick={x:0,y:0};$('stickHead').style.transform='';releaseCapture($('stick'),e.pointerId)}
for(let t of ['pointercancel','pointerup','lostpointercapture'])$('stick').addEventListener(t,endStick);
$('look').addEventListener('pointerdown',e=>{if(!inputAllowed()||lookPointer!==null)return;e.preventDefault();lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY};capture($('look'),e.pointerId)});$('look').addEventListener('pointermove',e=>{if(ownsPointer(lookPointer?.id,e.pointerId)&&inputAllowed()){const scale=pointerScale(app.getBoundingClientRect().width,app.offsetWidth);game.aim(-(e.clientX-lookPointer.x)*scale*.004,-(e.clientY-lookPointer.y)*scale*.003);lookPointer.x=e.clientX;lookPointer.y=e.clientY}});
function endLook(e){if(!ownsPointer(lookPointer?.id,e.pointerId))return;lookPointer=null;releaseCapture($('look'),e.pointerId)}
for(let t of ['pointerup','pointercancel','lostpointercapture'])$('look').addEventListener(t,endLook);
 // Captured pointers can disappear when the system steals a gesture: clean up on the window too.
 for(const t of ['pointerup','pointercancel'])addEventListener(t,e=>{endStick(e);endLook(e);endAttackPointer(e,t==='pointercancel')});
addEventListener('keydown',e=>{if(!inputAllowed()&&e.key!=='Escape')return;if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();let k=e.key.toLowerCase();keys.add(k);if(e.repeat)return;if(k===' ')attackStart();if(k==='shift')game.dodge();if(k==='e')game.interact();if(k==='q')game.swapWeapon();if(k==='escape'&&active&&game&&!game.s.overlay)pause()});addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());if(e.key===' ')attackEnd()});addEventListener('blur',()=>{clearInput();if(document.hidden&&inputAllowed())pause()});document.addEventListener('visibilitychange',()=>{clearInput();if(document.hidden&&inputAllowed())pause();else queueOrientation()});
function pause(){if(!game||game.s.overlay)return;game.togglePause();clearInput();syncMusic()}
$('pause').onclick=pause;$('resume').onclick=pause;$('quit').onclick=()=>{active=false;app.classList.remove('playing');clearInput();music.pause();show('pauseScreen',false);controls.forEach(id=>show(id,false));for(let id of ['arenaLabel','timing','feedback','compat','dialog'])show(id,false);show('home')};
$('musicToggle').onclick=()=>{musicOn=!musicOn;$('musicToggle').textContent='音乐 '+(musicOn?'开':'关');$('musicToggle').setAttribute('aria-pressed',musicOn);if(musicOn){audioUnlock();if(introPart==='crow')crowCall()}else stopCrow();syncMusic()};
function finish(){if(!active)return;active=false;app.classList.remove('playing');clearInput();music.pause();for(let id of [...controls,'happyText','arenaLabel','timing','feedback','compat','intro','dialog'])show(id,false);const d=receiptData(game.s);for(let [id,key] of [['endTitle','title'],['endMessage','message'],['endingLabel','ending'],['stars','stars'],['endScore','score'],['rank','rank']]){$(id).textContent=d[key];$(id).hidden=!d[key]}$('resultRows').replaceChildren(...d.rows.map(([k,v])=>{let row=document.createElement('div');row.className='result-row';let a=document.createElement('span'),b=document.createElement('strong');a.textContent=k;b.textContent=v;row.append(a,b);return row}));show('end');$('end').scrollTop=0;prepareReceipt(d)}
$('retry').onclick=()=>start();
$('settings').onclick=()=>{clearReceipt();show('end',false);show('home')};
let receiptURL=null,receiptFile=null,receiptRevision=0,receiptSharing=false;
function clearReceipt(){
 receiptRevision++;receiptSharing=false;receiptFile=null;if(receiptURL){URL.revokeObjectURL(receiptURL);receiptURL=null}
 show('receiptPreview',false);$('saveReceipt').disabled=true;$('saveReceipt').setAttribute('aria-busy','false');
}
function receiptCanvas(data){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),W=840;
 const ink='#332b25',red='#a53731',paper='#f5e4ba',line='#ae9369';
 canvas.width=W;canvas.height=(data.score?636:538)+data.rows.length*60+170;
 const H=canvas.height,center=W/2,margin=62;
 const font=(size,bold=true)=>ctx.font=(bold?'900 ':'500 ')+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
 function text(str,x,y,size,color=ink,align='center',bold=true){font(size,bold);ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(str,x,y)}
 function wrapped(str,y,size,maxWidth=690,leading=size*1.42,color=ink){
  font(size);let rows=[],row='';for(let ch of str){if(row&&ctx.measureText(row+ch).width>maxWidth){rows.push(row);row=''}row+=ch}if(row)rows.push(row);
  rows.forEach((r,i)=>text(r,center,y+i*leading,size,color));return y+rows.length*leading
 }
 function rule(y,dashed=false){ctx.strokeStyle=line;ctx.lineWidth=2;ctx.setLineDash(dashed?[9,8]:[]);ctx.beginPath();ctx.moveTo(margin,y);ctx.lineTo(W-margin,y);ctx.stroke();ctx.setLineDash([])}
 // Paper edge: a ticket silhouette with small torn teeth.
 ctx.fillStyle=paper;ctx.beginPath();ctx.moveTo(0,12);for(let x=0;x<=W;x+=20){ctx.lineTo(x,12);ctx.lineTo(x+10,0)}ctx.lineTo(W,12);ctx.lineTo(W,H-12);for(let x=W;x>=0;x-=20){ctx.lineTo(x,H-12);ctx.lineTo(x-10,H)}ctx.lineTo(0,H-12);ctx.closePath();ctx.fill();
 ctx.strokeStyle=red;ctx.lineWidth=3;ctx.strokeRect(26,33,W-52,H-66);
 text('冷场应对指北',center,112,65,red);text('TIGHT 2.5!',center,192,38,ink);rule(237);
 text(data.ending,center,275,28,red);
 let y=wrapped(data.title,337,48,680,60,red);
 if(data.stars){text(data.stars,center,y+19,52,'#a86b1d');text(data.score,center,y+91,68,ink);y+=130}
 text(data.rank,center,y+24,32,ink);y+=67;rule(y,true);y+=38;
 for(let [key,value] of data.rows){text(key,margin+5,y,29,ink,'left',false);text(value,W-margin-5,y,29,ink,'right');y+=60}
 rule(y-8,true);
 wrapped(data.message,y+43,27,655,39,red);
 return canvas;
}
function prepareReceipt(data){
 clearReceipt();const revision=receiptRevision;
 try{const canvas=receiptCanvas(data);canvas.toBlob(blob=>{
  if(!blob||revision!==receiptRevision)return;
  receiptURL=URL.createObjectURL(blob);if(typeof File==='function')receiptFile=new File([blob],'冷场应对指北-演出小票.png',{type:'image/png'});
  $('receiptImage').src=receiptURL;$('receiptDownload').href=receiptURL;$('saveReceipt').disabled=false;
 },'image/png')}catch(e){console.warn('Receipt generation unavailable',e)}
}
function revealReceipt(){if(!receiptURL)return;show('receiptPreview');$('receiptPreview').scrollIntoView?.({block:'nearest',behavior:'smooth'})}
$('saveReceipt').onclick=async()=>{
 if(!receiptURL||receiptSharing)return;
 if(receiptFile&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'){
  try{if(navigator.canShare({files:[receiptFile]})){receiptSharing=true;await navigator.share({files:[receiptFile],title:'冷场应对指北演出小票'});return}}catch(e){if(e.name==='AbortError')return}finally{receiptSharing=false}
 }
 revealReceipt();
};

function bookAt(i){bookIdx=(i+glossary.length)%glossary.length;$('bookIndex').value=String(bookIdx);let [term,cn,real,fun]=glossary[bookIdx];let d=$('bookContent');d.replaceChildren();for(let [tag,val] of [['h3',term],['h4',cn],['h5','正经释义'],['p',real],['h5','本游戏释义'],['p',fun]]){let e=document.createElement(tag);e.textContent=val;d.append(e)}d.scrollTop=0;$('book').querySelector('section').scrollTop=0}
glossary.forEach(([a,b],i)=>{let o=document.createElement('option');o.value=i;o.textContent=a+' · '+b;$('bookIndex').append(o)});$('bookIndex').onchange=e=>bookAt(+e.target.value);$('prevBook').onclick=()=>bookAt(bookIdx-1);$('nextBook').onclick=()=>bookAt(bookIdx+1);
document.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>{bookFrom=$('home').hidden?'end':'home';show(bookFrom,false);show('book');bookAt(0)});$('closeBook').onclick=()=>{show('book',false);show(bookFrom)};

window.__COLD_STAGE_READY__=true;$('start').disabled=false;$('start').textContent='上台演出！';show('bootError',false);document.querySelectorAll('[data-book]').forEach(b=>b.disabled=false);
