import {brandFaviconSvg,STATIC_FAVICON} from './brandFavicon.mjs';
// Reference-count real pending work; concurrent requests cannot end each other's indicator.
export {STATIC_FAVICON};
let pending=0,timer,angle=0;const listeners=new Set();
export const loadingSnapshot=()=>pending>0;
export function subscribeLoading(fn){listeners.add(fn);return()=>listeners.delete(fn);}
function icon(){if(typeof document==='undefined')return null;let link=document.querySelector('link[rel="icon"]');if(!link){link=document.createElement('link');link.rel='icon';document.head.append(link);}return link;}
function frame(){const link=icon();if(!link)return;const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;angle=reduced?0:(angle+36)%360;link.href='data:image/svg+xml,'+encodeURIComponent(brandFaviconSvg({loading:true,angle}));}
function update(){if(typeof document!=='undefined'){if(pending&&!timer){frame();timer=setInterval(frame,120);}if(!pending){clearInterval(timer);timer=null;const link=icon();if(link)link.href=STATIC_FAVICON;}document.documentElement.dataset.loading=String(pending>0);}listeners.forEach(fn=>fn());}
export function beginPageLoading(){pending++;update();let done=false;return()=>{if(done)return;done=true;pending=Math.max(0,pending-1);update();};}
