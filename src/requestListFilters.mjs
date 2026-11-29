import {businessSearchText,businessText} from './businessText.mjs';
import {includesLocalized} from './localizedSearch.mjs';
export const REQUEST_SEARCH_FIELDS = [['all','全部欄位'],['id','委託單號'],['product','產品／專案'],['testItems','試驗項目'],['requester','委託人'],['dueDate','需求日期']];
export function matchesRequestSearch(request, query, field='all') {
 const values={id:[request.id],product:[request.productCode,request.product,request.project,businessText('request',request,'project',{language:'en'})],testItems:[...(request.testItems||[]),businessText('request',request,'title',{language:'en'})],requester:[request.requester],dueDate:[request.dueDate]};
 return includesLocalized((field==='all'?[...Object.values(values).flat(),request.department,businessSearchText('request',request)]:values[field]||[]).join(' '),query.trim());
}
