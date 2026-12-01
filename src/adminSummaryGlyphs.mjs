// Explicit label-to-icon mappings for administration summaries.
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

export const ADMIN_GLYPH_TONES={
 records:'blue',certificate:'violet',verified:'teal','calendar-clock':'amber','user-minus':'rose',
 database:'blue','database-alert':'rose',storage:'violet',server:'teal','clock-lock':'blue',key:'amber',
 clipboard:'violet','lab-history':'cyan',target:'indigo',hourglass:'amber',progress:'cyan','folder-check':'teal',
 users:'blue',hierarchy:'violet','map-pin':'cyan',files:'amber','file-check':'teal',lock:'blue',chip:'violet',
 shield:'teal',fingerprint:'amber',clock:'amber','send-check':'teal','mail-x':'rose',help:'violet',messages:'cyan',
 cancelled:'rose',tokens:'violet',coins:'amber',calendar:'blue',route:'cyan','file-plus':'blue',
 'shield-check':'teal',download:'cyan',activity:'indigo','file-chart':'violet',inbox:'cyan',flask:'indigo',eye:'cyan',
};
