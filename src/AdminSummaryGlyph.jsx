// Administration-only outline glyphs. Summary labels choose explicit, stable meanings.
const paths={
 records:'M6 3h9l4 4v14H6z M15 3v5h4 M9 11h7 M9 15h4 M9 18h3',
 certificate:'M6 3h12v12H6z M9 6h6 M9 9h6 M9 15v6l3-2 3 2v-6 M10 12h4',
 verified:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M8 12l3 3 5-6',
 'calendar-clock':'M4 5h16v8 M4 5v15h7 M8 3v4 M16 3v4 M4 10h16 M21 17a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M16 14v3l2 1',
 'user-minus':'M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M3 21v-2a7 7 0 0 1 14 0v2 M17 10h5',
 database:'M4 6c0-4 16-4 16 0s-16 4-16 0 M4 6v12c0 4 16 4 16 0V6 M4 12c0 4 16 4 16 0',
 'database-alert':'M4 6c0-4 16-4 16 0s-16 4-16 0 M4 6v12c0 3 7 4 11 3 M20 6v5 M4 12c0 3 8 4 12 3 M19 15v3 M19 21h.01',
 storage:'M5 4h14l3 11v5H2v-5z M2 15h20 M6 18h.01 M10 18h.01',
 server:'M3 4h18v6H3z M3 14h18v6H3z M7 7h.01 M7 17h.01 M11 7h6 M11 17h6',
 'clock-lock':'M13 21a9 9 0 1 1 8-10 M12 7v5l-3 2 M16 16v-2a2 2 0 0 1 4 0v2 M14 16h8v6h-8z',
 key:'M14 9a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M13 12l8 8 M17 16l3-3 M19 18l3-3',
 clipboard:'M9 5H5v16h14V5h-4 M9 3h6v4H9z M8 11h8 M8 15h8 M8 18h5',
 'lab-history':'M8 3h6 M9 3v6L4 19a2 2 0 0 0 2 3h7 M14 3v6l2 4 M7 16h6 M22 17a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M17 14v3l2 1',
 target:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M12 12h.01',
 hourglass:'M6 3h12 M6 21h12 M7 3v5l5 4-5 4v5 M17 3v5l-5 4 5 4v5 M9 18h6',
 progress:'M4 19V5 M4 19h16 M8 14l4-4 3 2 5-7 M16 5h4v4',
 'folder-check':'M3 6h6l2 3h10v11H3z M8 14l3 3 5-5',
 users:'M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M2 21v-2a8 8 0 0 1 16 0v2 M17 3a4 4 0 0 1 0 8 M22 21v-2a7 7 0 0 0-4-6',
 hierarchy:'M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4 M6 16v-4h12v4',
 'map-pin':'M19 10c0 6-7 11-7 11S5 16 5 10a7 7 0 1 1 14 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 files:'M9 3h10v14H9z M5 7H3v14h12v-2 M12 7h4 M12 10h4 M12 13h3',
 'file-check':'M5 3h10l4 4v14H5z M15 3v5h4 M8 14l3 3 5-6',
 lock:'M7 10V7a5 5 0 0 1 10 0v3 M4 10h16v12H4z M12 15v3',
 chip:'M7 7h10v10H7z M10 10h4v4h-4z M9 3v4 M15 3v4 M9 17v4 M15 17v4 M3 9h4 M3 15h4 M17 9h4 M17 15h4',
 shield:'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z',
 fingerprint:'M5 14v-3a7 7 0 0 1 14 0v3 M8 17v-6a4 4 0 0 1 8 0v5 M11 20v-9a1 1 0 0 1 2 0v8 M5 18v2 M19 18v2 M16 20v1',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2',
 'send-check':'M3 5h18v10 M3 5v14h9 M3 5l9 7 9-7 M14 19l3 3 5-6',
 'mail-x':'M3 5h18v14H3z M3 5l9 7 9-7 M9 14l6 4 M15 14l-6 4',
 help:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5 M12 17h.01',
 messages:'M3 4h15v11H8l-5 4z M18 8h3v13l-5-3h-5v-3 M7 8h7 M7 11h4',
 cancelled:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M8 8l8 8 M16 8l-8 8',
 tokens:'M4 7h15 M16 4l3 3-3 3 M20 17H5 M8 14l-3 3 3 3 M11 11h2v2h-2z',
 coins:'M4 6c0-4 12-4 12 0s-12 4-12 0 M4 6v5c0 3 7 4 11 2 M4 11v5c0 3 7 4 11 2 M21 16a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M16 14v4',
 calendar:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2 M8 17h2',
 route:'M6 7a3 3 0 1 1 0-6 3 3 0 0 1 0 6 M18 23a3 3 0 1 1 0-6 3 3 0 0 1 0 6 M6 7v7c0 4 12-4 12 0v3 M12 9l3-3-3-3 M8 6h7',
 'file-plus':'M5 3h10l4 4v14H5z M15 3v5h4 M12 11v7 M8.5 14.5h7',
 'shield-check':'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z M8 12l3 3 5-6',
 download:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',
 activity:'M3 12h4l3-8 4 16 3-8h4',
 'file-chart':'M5 3h10l4 4v14H5z M15 3v5h4 M8 17v-3 M12 17v-6 M16 17v-4',
};
export const ADMIN_STAT_GLYPHS={
 '資格紀錄':'certificate','有效':'verified','即將到期':'calendar-clock','未建檔人員':'user-minus',
 '資料來源':'database','來源異常':'database-alert','來源大小':'storage','後端健康':'server',
 Session:'clock-lock','寫入權限':'key','管理紀錄':'clipboard','實驗室紀錄':'lab-history',
 '追蹤項目':'target','待處理':'hourglass','改善中':'progress','已結案':'folder-check',
 '現有人員':'users','部門':'hierarchy','設備據點':'map-pin','報告索引':'files',
 '電子委託來源':'clipboard','委託審查來源':'file-check',
};
export const SECURITY_SUMMARY_GLYPHS={'Session 與 Cookie':'lock','AI 與費用':'chip','資料隔離':'shield','MFA 與安全中心':'fingerprint'};
export const DELIVERY_STATE_GLYPHS={QUEUED:'clock',SENT:'send-check',FAILED:'mail-x',UNKNOWN:'help'};
export const ADMIN_ENGINE_GLYPHS={E1:'shield-check',E2:'calendar',E3:'file-chart',E4:'messages'};
export default function AdminSummaryGlyph({name='records'}){
 return <svg data-admin-glyph={name} viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[name]||paths.records}/></svg>;
}
