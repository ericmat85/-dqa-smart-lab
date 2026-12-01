import AdminSummaryGlyph from './AdminSummaryGlyph.jsx';
import './AdminWorkflowTimeline.css';

const nodes=[
 {name:'clipboard',tone:'blue'},
 {name:'shield-check',tone:'violet'},
 {name:'calendar',tone:'cyan'},
 {name:'inbox',tone:'amber'},
 {name:'flask',tone:'indigo'},
 {name:'verified',tone:'teal'},
 {name:'file-check',tone:'violet'},
 {name:'eye',tone:'cyan'},
 {name:'folder-check',tone:'teal'},
];
// This is a read-only map of the workflow, not an individual request's progress.
export default function AdminWorkflowTimeline({items}){
 return <ol className="admin-flow-strip admin-workflow-timeline" aria-label="工作流程">{items.map(item=><li key={item.id}>
  <span className="admin-workflow-node" aria-hidden="true"><AdminSummaryGlyph {...nodes[item.id-1]}/></span>
  <div className="admin-workflow-caption"><span className="admin-workflow-label"><span className="admin-workflow-order" aria-hidden="true">{item.id}</span>{item.stage}</span><small className="admin-workflow-count">{item.count}</small></div>
 </li>)}</ol>;
}
