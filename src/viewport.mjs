// Layout and pointer coordinates share the same game viewport, independent of pinch zoom.
export function viewportBox(v, width, height){
 const positive=(n,f)=>Number.isFinite(n)&&n>0?n:f;
 const scale=positive(v?.scale,1);
 const w=Math.max(1,Math.round(positive(v?.width,width)*scale)),h=Math.max(1,Math.round(positive(v?.height,height)*scale));
 return {width:w,height:h,left:Number.isFinite(v?.offsetLeft)?v.offsetLeft:0,top:Number.isFinite(v?.offsetTop)?v.offsetTop:0,scale,portrait:h>w};
}
export function viewportChanged(a,b){return !a||Math.abs(a.width-b.width)>1||Math.abs(a.height-b.height)>1||Math.abs(a.left-b.left)>1||Math.abs(a.top-b.top)>1||Math.abs(a.scale-b.scale)>.005}
export function pointerScale(rectWidth,layoutWidth){return rectWidth>0&&layoutWidth>0?layoutWidth/rectWidth:1}
export function ownsPointer(owner,id){return owner!==null&&owner!==undefined&&owner===id}
