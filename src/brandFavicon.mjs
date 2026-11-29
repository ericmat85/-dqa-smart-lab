export const STATIC_FAVICON='/favicon.svg?v=brand-20261129';
// Keep the molecular node mark stationary while its outer loading arc advances.
export function brandFaviconSvg({loading=false,angle=0}={}){
 const rotation=Number.isFinite(angle)?((angle%360)+360)%360:0;
 const ring=loading?`<circle cx="32" cy="32" r="29.5" fill="none" stroke="#dbe5f4" stroke-width="4"/><circle class="favicon-loading-orbit" cx="32" cy="32" r="29.5" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round" stroke-dasharray="42 144" transform="rotate(${rotation} 32 32)"/>`:'';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>DQA Smart Lab</title>${ring}<circle cx="32" cy="32" r="25" fill="#12365b"/><path d="M32 18v14L19 41m13-9 13 9" fill="none" stroke="#7dd3fc" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="17" r="5.5" fill="#fff"/><circle cx="19" cy="41" r="5.5" fill="#fff"/><circle cx="45" cy="41" r="5.5" fill="#fff"/><circle cx="32" cy="32" r="5" fill="#67e8c7"/></svg>`;
}
