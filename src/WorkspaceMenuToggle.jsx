import './WorkspaceControls.css';
export default function WorkspaceMenuToggle({className='',label,controls,expanded,onClick}){
 return <button type="button" className={`workspace-menu-toggle ${className}`} aria-label={label} aria-controls={controls} aria-expanded={expanded} title={expanded?'收合側邊欄':'展開側邊欄'} onClick={onClick}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" data-menu-state={expanded?'collapse':'expand'} aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9 4.5v15"/><path d={expanded?'m15.5 9-3 3 3 3':'m12.5 9 3 3-3 3'}/></svg></button>;
}
