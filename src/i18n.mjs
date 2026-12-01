import {ENGLISH_UI} from './uiEnglishDictionary.mjs';
import {readUiPreferences} from './uiPreferences.mjs';
import {ENGLISH_UI_TEMPLATES} from './i18n.en.mjs';
import {compileUiTemplates,matchUiTemplate,composeUiText} from './uiTranslationTemplates.mjs';
export {ENGLISH_UI} from './uiEnglishDictionary.mjs';
const templates=compileUiTemplates(ENGLISH_UI_TEMPLATES),compose=composeUiText(ENGLISH_UI);
let locale=readUiPreferences().language;
export const currentUiLanguage=()=>locale;
if(typeof window!=='undefined'){
 const refresh=()=>{locale=readUiPreferences().language;};
 window.addEventListener('storage',refresh);window.addEventListener('dqa:ui-preferences',refresh);window.addEventListener('dqa:business-change',refresh);
}
export function translateText(value,language=locale,depth=0){
 if(language!=='en'||typeof value!=='string'||!/[\p{Script=Han}]/u.test(value))return value;
 const text=value.trim();
 const projectRecovered=text.match(/^已確認 (\d+) 個分項已(送出主管簽核|儲存為草稿)。目前填寫內容仍保留，請先查閱已儲存專案。$/);if(projectRecovered)return `Confirmed: ${projectRecovered[1]} items ${projectRecovered[2]==='儲存為草稿'?'saved as drafts':'submitted for supervisor approval'}. Your entries are retained. Review the saved project first.`;
 const subtrialCount=text.match(/^(\d+) 個子試驗$/);if(subtrialCount)return `${subtrialCount[1]} Subtests`;
 const engineDisabled=text.match(/^關閉後停止新的 (E[1-4]) 模型請求，既有結果保留。$/);if(engineDisabled)return `Disabling ${engineDisabled[1]} stops new model requests and keeps existing results.`;
 const savedSamples=text.match(/^已儲存\s*(\d+)\s*組編號$/);if(savedSamples)return `Saved ${savedSamples[1]} sample IDs`;
 const sampleNumber=text.match(/^樣品\s*(\d+)\s*編號$/);if(sampleNumber)return `Sample ${sampleNumber[1]} ID`;
 const refreshed=text.match(/^已於\s*(.+?)\s*[（(]台灣時間[）)]\s*重新讀取(?:本機)?資料[。.]?$/);if(refreshed)return `Data refreshed at ${refreshed[1]} (Taiwan time).`;
 const approval=text.match(/^核准第\s*(\d+)\s*階$/);if(approval)return `Approve level ${approval[1]}`;
 if(ENGLISH_UI[text])return value.replace(text,ENGLISH_UI[text]);
 // Translate known generated paragraphs line by line before applying dynamic templates.
 if(depth<4&&text.includes('\n'))return value.replace(text,text.split('\n').map(line=>translateText(line,language,depth+1)).join('\n'));
 const confirmedCount=text.match(/^確認排程（(\d+)）$/);if(confirmedCount)return `Confirm schedule (${confirmedCount[1]})`;
 const requestCount=text.match(/^共 (\d+) 筆(借用)? · 每頁最多 (\d+) 筆(.*)$/);if(requestCount)return `${requestCount[1]} ${requestCount[2]?'loans':'records'} · Up to ${requestCount[3]} per page${requestCount[4]?' · Due dates and workflow status are shown separately':''}`;
 const page=text.match(/^第\s*(\d+)\s*頁$/);if(page)return `Page ${page[1]}`;
 const version=text.match(/^第\s*(\d+)\s*版$/);if(version)return `Version ${version[1]}`;
 const level=text.match(/^核准第\s*(\d+)\s*階$/);if(level)return `Approve level ${level[1]}`;
 const rehearsalProgress=text.match(/^推進至 (50|100)%$/);if(rehearsalProgress)return 'Advance to '+rehearsalProgress[1]+'%';
 const rehearsalConfirm=text.match(/^輸入 FLOW TEST (.+)$/);if(rehearsalConfirm)return 'Type FLOW TEST '+rehearsalConfirm[1];
 const count=text.match(/^(\d+)\s*(天|筆|項|件|台|小時|分鐘)$/);if(count)return `${count[1]} ${ENGLISH_UI[count[2]]}`;
 const empty=text.match(/^目前沒有可查閱的(.+)。$/);if(empty)return `No ${translateText(empty[1],language).toLowerCase()} available.`;
 const pageRange=text.match(/^第\s*(\d+)\s*[–-]\s*(\d+)\s*筆，共\s*(\d+)\s*筆$/);if(pageRange)return `Showing ${pageRange[1]}–${pageRange[2]} of ${pageRange[3]}`;
 const total=text.match(/^試驗排程總計 (\d+) 筆$/);if(total)return `${total[1]} total test schedules`;
 const rowCount=text.match(/^(.+) (\d+) 筆$/);if(rowCount&&ENGLISH_UI[rowCount[1]])return `${ENGLISH_UI[rowCount[1]]}: ${rowCount[2]} records`;
 const conflicts=text.match(/^另有 (\d+) 筆排程衝突$/);if(conflicts)return `Another ${conflicts[1]} scheduling conflicts`;
 const reserved=text.match(/^(\d+) 筆已預約、尚未開始$/);if(reserved)return `${reserved[1]} reserved; not yet started`;
 const notices=text.match(/^目前有 (\d+) 項待處理事項$/);if(notices)return `${notices[1]} pending items`;
 const examples=text.match(/^例如：(.*)$/);if(examples)return `Example: ${examples[1]}`;
 const search=text.match(/^搜尋(試驗報告|試驗規範|試驗手冊|報告範本)名稱…$/);if(search)return `Search ${translateText(search[1],language).toLowerCase()}…`;
 const waiting=text.match(/^等待 (\d+) 天$/);if(waiting)return `Waiting ${waiting[1]} days`;
 const tableSummary=text.match(/^顯示 (\d+)／(\d+) 筆(.*)$/);if(tableSummary)return `Showing ${tableSummary[1]} of ${tableSummary[2]} records${tableSummary[3]?': '+translateText(tableSummary[3],language):''}`;
 const safetyStock=text.match(/^低於安全庫存 (\d+) (.+)$/);if(safetyStock)return `Below safety stock: ${safetyStock[1]} ${translateText(safetyStock[2],language)}`;
 const sourceSummary=text.match(/^(\d+) 個來源 · (\d+) 項異常$/);if(sourceSummary)return `${sourceSummary[1]} sources · ${sourceSummary[2]} errors`;
 const categorySummary=text.match(/^(設備|物料) · (\d+) 個分類$/);if(categorySummary)return `${translateText(categorySummary[1],language)} · ${categorySummary[2]} categories`;
 const columnCount=text.match(/^(\d+)／(\d+) 欄$/);if(columnCount)return `${columnCount[1]}/${columnCount[2]} columns`;
 const exportCount=text.match(/^匯出目前篩選結果 · (\d+) 筆$/);if(exportCount)return `Export current results · ${exportCount[1]} records`;
 const reportScope=text.match(/^(.+。) 顯示 (\d+)／(\d+) 筆；匯出包含全部篩選結果，不限目前頁碼。$/);if(reportScope)return `${translateText(reportScope[1],language)} Showing ${reportScope[2]} of ${reportScope[3]} records. Exports include all matching rows across all pages.`;
 const fieldRequired=text.match(/^(.+)(?:為必填|為必填欄位)[。！]?$/);if(fieldRequired&&ENGLISH_UI[fieldRequired[1]])return `${ENGLISH_UI[fieldRequired[1]]} is required.`;
 if(/^[＋+✓↪←⚙⌕]/.test(text)){const mark=text.match(/^([＋+✓↪←⚙⌕]\s*)(.+)$/);if(mark&&ENGLISH_UI[mark[2]])return `${mark[1]}${ENGLISH_UI[mark[2]]}`;}
 if(depth<4){const translated=matchUiTemplate(text,templates,part=>translateText(part,language,depth+1));if(translated!==null)return value.replace(text,translated);}
 return value.replace(text,compose(text));
}
