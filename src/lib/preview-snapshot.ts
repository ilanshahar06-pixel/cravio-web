// A picture of the running preview, for visual feedback. The preview is sandboxed without
// same-origin, so the builder can't read its pixels, and libraries like html2canvas can't run
// inside it either (they clone the page into a frame the sandbox makes cross-origin). So a small
// script inside the preview draws what is on screen itself: backgrounds, borders, text, form
// fields, and the pixels of its canvases and videos (where most games draw), then sends the JPEG
// back. It is an approximation of the page, good enough to show where the marks are.

const SNAPSHOT_SCRIPT = String.raw`(function(){var PO="";try{PO=new URL(document.referrer).origin}catch(e){}
var NONE=/^(transparent|rgba\(0, 0, 0, 0\))$/;
function bg(){var c=getComputedStyle(document.body).backgroundColor;if(!c||NONE.test(c))c=getComputedStyle(document.documentElement).backgroundColor;return !c||NONE.test(c)?"#ffffff":c}
function px(v){return parseFloat(v)||0}
function rr(x,r,w,h,rad){rad=Math.max(0,Math.min(rad,w/2,h/2));x.beginPath();if(x.roundRect)x.roundRect(r.left,r.top,w,h,rad);else x.rect(r.left,r.top,w,h)}
function font(cs){return(cs.fontStyle||"normal")+" "+(cs.fontWeight||"400")+" "+(cs.fontSize||"16px")+" "+(cs.fontFamily||"sans-serif")}
function visible(r,W,H){return r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<H&&r.left<W}
function draw(sc,media){
var W=innerWidth,H=innerHeight,cv=document.createElement("canvas");cv.width=Math.round(W*sc);cv.height=Math.round(H*sc);
var x=cv.getContext("2d");x.scale(sc,sc);x.fillStyle=bg();x.fillRect(0,0,W,H);x.textBaseline="middle";
var els=document.body.getElementsByTagName("*"),n=Math.min(els.length,4000),words=0;
for(var i=0;i<n;i++){var el=els[i],cs=getComputedStyle(el);
if(cs.display==="none"||cs.visibility==="hidden"||px(cs.opacity)===0&&cs.opacity!=="")continue;
var tag=el.tagName;if(tag==="SCRIPT"||tag==="STYLE"||tag==="NOSCRIPT"||tag==="TEMPLATE")continue;
var r=el.getBoundingClientRect();if(!visible(r,W,H))continue;
x.globalAlpha=Math.max(0.05,Math.min(1,cs.opacity===""?1:px(cs.opacity)));
var rad=px(cs.borderTopLeftRadius);
if(cs.backgroundColor&&!NONE.test(cs.backgroundColor)){x.fillStyle=cs.backgroundColor;rr(x,r,r.width,r.height,rad);x.fill()}
else if(/gradient/.test(cs.backgroundImage)){var m=cs.backgroundImage.match(/rgba?\([^)]*\)/);if(m){x.fillStyle=m[0];rr(x,r,r.width,r.height,rad);x.fill()}}
var bw=px(cs.borderTopWidth);if(bw>0&&cs.borderTopStyle!=="none"&&!NONE.test(cs.borderTopColor)){x.strokeStyle=cs.borderTopColor;x.lineWidth=bw;rr(x,{left:r.left+bw/2,top:r.top+bw/2},r.width-bw,r.height-bw,rad);x.stroke()}
if(tag==="CANVAS"||tag==="VIDEO"||tag==="IMG"){
var local=tag!=="IMG"||/^(data|blob):/.test(el.currentSrc||el.src||"");
if(media&&local){try{x.drawImage(el,r.left,r.top,r.width,r.height)}catch(e){}}
else if(tag==="IMG"){x.fillStyle="rgba(127,127,127,.25)";x.fillRect(r.left,r.top,r.width,r.height)}}
if((tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT")&&el.type!=="hidden"&&el.type!=="checkbox"&&el.type!=="radio"&&el.type!=="range"){
var v=tag==="SELECT"?(el.options[el.selectedIndex]||{}).text||"":el.value||el.placeholder||"";
if(v){x.font=font(cs);x.fillStyle=el.value?cs.color:"rgba(127,127,127,.9)";x.textAlign=cs.direction==="rtl"?"right":"left";x.fillText(String(v).slice(0,80),cs.direction==="rtl"?r.right-px(cs.paddingRight):r.left+px(cs.paddingLeft),r.top+r.height/2);x.textAlign="left"}}
for(var c=el.firstChild;c&&words<6000;c=c.nextSibling){if(c.nodeType!==3||!/\S/.test(c.data))continue;
x.font=font(cs);x.fillStyle=cs.color;var t=c.data,re=/\S+/g,w,rg=document.createRange();
while((w=re.exec(t))&&words<6000){words++;rg.setStart(c,w.index);rg.setEnd(c,w.index+w[0].length);var b=rg.getBoundingClientRect();
if(visible(b,W,H))x.fillText(cs.textTransform==="uppercase"?w[0].toUpperCase():w[0],b.left,b.top+b.height/2)}}}
x.globalAlpha=1;return cv.toDataURL("image/jpeg",0.85)}
addEventListener("message",function(m){var q=m.data&&m.data.__cravioSnap;if(!q||m.source!==parent||m.origin!==PO)return;
var u=null,sc=Math.min(1.5,(q.max||1280)/Math.max(innerWidth,1));
// A canvas or video holding pictures from elsewhere can't be read; draw again without them.
try{u=draw(sc,true)}catch(e){try{u=draw(sc,false)}catch(e2){u=null}}
try{parent.postMessage({__cravioSnapResult:{id:q.id,dataUrl:u}},"*")}catch(e){}})})();`;

/** Script added to the preview: answers `{__cravioSnap:{id,max}}` with a JPEG of what is on screen. */
export const SNAPSHOT_HOOK = `<script>${SNAPSHOT_SCRIPT}</script>`;

/** Reads an answer to a snapshot request: a JPEG data URL, null for "couldn't draw", or undefined when it isn't the answer. */
export function readSnapshotResult(data: unknown, id: string): string | null | undefined {
  const r = (data as { __cravioSnapResult?: { id?: unknown; dataUrl?: unknown } } | null)
    ?.__cravioSnapResult;
  if (!r || r.id !== id) return undefined;
  return typeof r.dataUrl === "string" && /^data:image\/(jpeg|png);base64,/.test(r.dataUrl)
    ? r.dataUrl
    : null;
}

/** A picture of the preview's visible area, or null after `timeout` ms. */
export function snapshotPreview(
  win: Window | null | undefined,
  max = 1280,
  timeout = 7000,
): Promise<string | null> {
  if (!win) return Promise.resolve(null);
  const id = Math.random().toString(36).slice(2);
  return new Promise((resolve) => {
    const done = (v: string | null) => {
      window.removeEventListener("message", onMsg);
      clearTimeout(timer);
      resolve(v);
    };
    const onMsg = (e: MessageEvent) => {
      if (e.source !== win || e.origin !== "null") return;
      const v = readSnapshotResult(e.data, id);
      if (v !== undefined) done(v);
    };
    const timer = setTimeout(() => done(null), timeout);
    window.addEventListener("message", onMsg);
    win.postMessage({ __cravioSnap: { id, max } }, "*");
  });
}

/** A size inside `max` on its long side with the same shape (never larger than given). */
export function fitSize(w: number, h: number, max: number): { w: number; h: number } {
  const W = Math.max(1, w);
  const H = Math.max(1, h);
  const k = Math.min(1, max / Math.max(W, H));
  return { w: Math.round(W * k), h: Math.round(H * k) };
}
