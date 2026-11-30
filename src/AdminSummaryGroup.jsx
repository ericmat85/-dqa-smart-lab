import './AdminSummaryGroup.css';

// Presentation only: callers retain their original elements, text and event handlers.
export function AdminSummaryGroup({as:Container='div',className='',children,...props}) {
 return <Container {...props} data-admin-summary="" className={`admin-summary-group admin-summary-surface ${className}`.trim()}>{children}</Container>;
}
export function AdminSummaryIcon({children,tone='primary',className='',decorative=true}) {
 return <span aria-hidden={decorative||undefined} className={`admin-summary-icon admin-summary-tone-${tone} ${className}`.trim()}>{children}</span>;
}
export function AdminSummaryItem({as:Container='article',className='',icon,iconClassName='',tone,decorativeIcon=true,children,...props}) {
 return <Container {...props} className={`admin-summary-item ${className}`.trim()}>{icon&&<AdminSummaryIcon decorative={decorativeIcon} tone={tone} className={iconClassName}>{icon}</AdminSummaryIcon>}{children}</Container>;
}
