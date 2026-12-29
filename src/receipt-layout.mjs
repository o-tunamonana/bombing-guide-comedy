import {characters} from './player-names.mjs';
import {receiptImages} from './receipt-images.mjs';
// The art is the approved clay-film souvenir illustration; the stats are
// always composed at runtime from receiptData, never baked into artwork.
export async function loadReceiptArt(ending){
 const kind=ending==='happy'?'happy':ending==='knockout'?'knockout':'time';
 const load=src=>new Promise(resolve=>{
  const img=new Image();const timer=setTimeout(()=>resolve(null),15000);
  img.onload=()=>{clearTimeout(timer);resolve(img.naturalWidth&&img.naturalHeight?img:null)};
  img.onerror=()=>{clearTimeout(timer);resolve(null)};
  img.src=src;
 });
 // No receipt artwork request can time out merely because the mobile
 // network is slow. The original bytes are bundled; URL is a backup.
 return await load(receiptImages[kind])??await load('./assets/receipt-'+kind+'.webp');
}

export function receiptCanvas(data,art,cast=null){
 const cv=document.createElement('canvas'),W=1000,margin=76,red='#842f2b',ink='#382d26',paper='#fbecd6';
 const c=cv.getContext('2d');
 const serif='"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif';
 const sans='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
 cv.width=W;cv.height=2400;
 const font=(n,weight=600,family=sans)=>c.font=weight+' '+n+'px '+family;
 const lines=(s,n,max,weight=600,family=sans)=>{font(n,weight,family);let a=[],b='';for(const ch of characters(s)){if(b&&c.measureText(b+ch).width>max){a.push(b);b=''}b+=ch}if(b)a.push(b);return a};
 const hasScore=!!data.score,ph=art?Math.round((W-margin*2)*(art.naturalHeight||art.height)/(art.naturalWidth||art.width)):0;
 const titleLines=lines(data.title,56,W-margin*2,800,serif);
 const messageLines=lines(data.message,30,W-margin*2,600,serif);
 font(31,700);const maxValueWidth=Math.min(W-margin*2-120,Math.max(0,...data.rows.map(row=>c.measureText(row[1]).width)));
 const labelWidth=W-margin*2-maxValueWidth-28;
 const measuredRows=data.rows.map(([label,value])=>({value,labels:lines(label,31,labelWidth,500),values:lines(value,31,maxValueWidth+1,700)}));
 const statsHeight=measuredRows.reduce((sum,row)=>sum+59+Math.max(0,Math.max(row.labels.length,row.values.length)-1)*39,0);
 let H=218+(art?ph+20:0)+40+titleLines.length*70+20+(hasScore?133:0)+64+30+statsHeight+30+messageLines.length*44+80+(cast?410:0);
 cv.height=H;
 const tx=(s,x,y,n,color=ink,align='center',weight=600,family=sans)=>{font(n,weight,family);c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y)};
 const rule=(y,dashed=false)=>{c.strokeStyle='#a67c65';c.lineWidth=1.6;c.setLineDash(dashed?[6,7]:[]);c.beginPath();c.moveTo(margin,y);c.lineTo(W-margin,y);c.stroke();c.setLineDash([])};
 // Scalloped perforation, cream paper and restrained letterpress border.
 c.fillStyle=paper;c.beginPath();c.moveTo(0,20);
 for(let x=0;x<W;x+=25){c.quadraticCurveTo(x+12.5,37,x+25,20)}
 c.lineTo(W,H-20);for(let x=W;x>0;x-=25){c.quadraticCurveTo(x-12.5,H-37,x-25,H-20)}
 c.closePath();c.fill();c.save();c.clip();
 for(let i=0;i<24000;i++){let x=(i*71.217)%W,y=(i*139.217)%H;c.fillStyle=i%3?'#98694313':'#ffffff48';c.fillRect(x,y,1.2+(i%4)*.28,.9)}
 c.restore();
 c.strokeStyle=red;c.lineWidth=2;c.beginPath();c.moveTo(42,54);c.lineTo(W-42,54);c.lineTo(W-34,68);c.lineTo(W-34,H-68);c.lineTo(W-42,H-54);c.lineTo(42,H-54);c.lineTo(34,H-68);c.lineTo(34,68);c.closePath();c.stroke();
 tx('冷场应对指北',W/2,120,83,red,'center',800,serif);tx('TIGHT 2.5!',W/2,183,40,red,'center',700,'Georgia,serif');rule(214);
 let y=240;
 if(art){c.drawImage(art,margin,y,W-2*margin,ph);y+=ph+30}
 tx(data.ending,W/2,y+12,26,red,'center',600,serif);y+=50;
 for(const t of titleLines){tx(t,W/2,y+20,56,red,'center',800,serif);y+=70}
 if(hasScore){tx(data.stars,W/2,y+21,44,'#a16c26');tx(data.score,W/2,y+86,64,ink,'center',800);y+=133}
 tx(data.rank,W/2,y+24,32,ink,'center',700,data.ending==='隐藏结局'?'Georgia,serif':sans);y+=64;rule(y);y+=36;
 for(const row of measuredRows){row.labels.forEach((label,i)=>tx(label,margin,y+i*39,31,ink,'left',500));row.values.forEach((value,i)=>tx(value,W-margin,y+i*39,31,ink,'right',700));y+=59+Math.max(0,Math.max(row.labels.length,row.values.length)-1)*39}
 rule(y-22,true);
 if(cast){tx('本场观众定格',W/2,y+12,26,red,'center',700,serif);c.drawImage(cast,(W-540)/2,y+37,540,360);y+=410}
 for(const t of messageLines){tx(t,W/2,y+20,30,red,'center',600,serif);y+=44}
 return cv;
}
