// Shared by the pre-JavaScript shell, React indicator and pending-work favicon.
// Only internal IDs are accepted; no request data is inserted into the SVG.
const body='M37 14v26L17 79c-5 9 1 19 11 19h40c10 0 16-10 11-19L59 40V14Z';
export function loadingFlaskSvg(id,{phase=0}={}){
 if(!/^[A-Za-z][A-Za-z0-9_-]*$/.test(id))throw new Error('INVALID_FLASK_ID');
 const shift=Number.isFinite(phase)?((phase%1)+1)%1:0;
 const bubble=(x,y,r,delay)=>`<circle class="flask-bubble flask-bubble-${delay}" cx="${x}" cy="${y-((shift+delay/3)%1)*32}" r="${r}" fill="#e0f7ff" stroke="#7dd3fc" stroke-width="1"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 112" fill="none" aria-hidden="true" focusable="false">
 <defs><clipPath id="${id}-clip"><path d="${body}"/></clipPath><linearGradient id="${id}-liquid" x1="48" y1="58" x2="48" y2="100" gradientUnits="userSpaceOnUse"><stop stop-color="#38bdf8"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>
 <path class="flask-glass" d="${body}" fill="#eff6ff"/>
 <g clip-path="url(#${id}-clip)"><g class="flask-wave flask-wave-back"><path d="M-96 65q24-12 48 0t48 0t48 0t48 0t48 0t48 0v47H-96Z" fill="#7dd3fc" opacity=".6" transform="translate(${shift*96} 0)"/></g><g class="flask-wave flask-wave-front"><path d="M-96 73q24-10 48 0t48 0t48 0t48 0t48 0t48 0v39H-96Z" fill="url(#${id}-liquid)" transform="translate(${-shift*96} 0)"/></g>
 ${bubble(33,90,3,0)}${bubble(49,93,2,1)}${bubble(63,88,2.6,2)}
 <path d="M27 77l13-26" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".65"/></g>
 <path class="flask-outline" d="M32 14h32M37 14v26L17 79c-5 9 1 19 11 19h40c10 0 16-10 11-19L59 40V14" stroke="#2563eb" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="M40 20h16" stroke="#93c5fd" stroke-width="2" stroke-linecap="round"/>
 <circle class="flask-vapor flask-vapor-one" cx="43" cy="6" r="2" fill="#38bdf8"/><circle class="flask-vapor flask-vapor-two" cx="55" cy="3" r="1.5" fill="#60a5fa"/>
 </svg>`;
}
