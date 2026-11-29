# Trial and equipment catalog review — 2026-11-29

Scope: Demo catalog design, with native parameter and range validation. Method families below are references for review; no licensed clauses, latest editions, physical manufacturer data or conformity certificates have been verified. IEC catalog opens, but its search API returns origin HTTP 403 even after the domain grant; ISO also returns origin HTTP 403. Do not describe this update as international certification.

Existing 20 asset IDs and names are retained. User-authorized additions: EQ-021 programmable DC voltage bench; automatic insertion cycling mechanism on EQ-013. Mechanical shock and EMC use third-party equipment; manual drop does not allocate an internal asset. Existing case snapshots, signatures, reports and schedules are not rewritten.

| Trial | Method reference / scope | Equipment |
|---|---|---|
| 高溫試驗 | IEC 60068-2-2 | EQ-001, EQ-003, EQ-005, EQ-006, EQ-007, EQ-008, EQ-018 |
| 低溫試驗 | IEC 60068-2-1 | EQ-001, EQ-003, EQ-005, EQ-006, EQ-008 |
| 高溫高濕放置試驗 | IEC 60068-2-78 | EQ-005, EQ-006, EQ-007, EQ-008 |
| 溫度循環 | IEC 60068-2-14 | EQ-001, EQ-003, EQ-005, EQ-006, EQ-008 |
| 熱衝擊 | IEC 60068-2-14 | EQ-016 |
| 振動試驗 | IEC 60068-2-6 | EQ-009, EQ-010 |
| 機械衝擊試驗 | IEC 60068-2-27 | External equipment |
| IPX6K 防水試驗 | ISO 20653 | EQ-012 |
| 鹽霧試驗 | ISO 9227 / IEC 60068-2-11 | EQ-011 |
| ESD 靜電 | IEC 61000-4-2 | EQ-015 |
| EMC 電磁相容 | CISPR 25 / ISO 11452-2 | External equipment |
| 日照試驗 | ISO 4892-3 | EQ-017 |
| 溫濕度試驗 | IEC 60068-2-30 | EQ-005, EQ-006, EQ-008 |
| 防塵試驗 | ISO 20653 / IEC 60529 | EQ-002 |
| 拉力試驗 | IEC 60512-13-2 | EQ-013 |
| 量測觀察 | IEC 60068-1 / ISO 14253-1 | EQ-019 |
| 跌落試驗 | IEC 60068-2-31 | Manual; no equipment |
| 插拔試驗 | IEC 60512-9-1 / IEC 60512-13-2 | EQ-013 |
| 電壓變動試驗 | ISO 16750-2 | EQ-021 |
| 高溫運作試驗 | IEC 60068-2-2 | EQ-001, EQ-003, EQ-005, EQ-006, EQ-007, EQ-008, EQ-018 |
| 複合式環境試驗 | IEC 60068-2-2 / IEC 60068-2-78 | EQ-001, EQ-003, EQ-005, EQ-006, EQ-007, EQ-008, EQ-018 |
| 一般性能試驗 | RTETS-5-C-50-16（內規，未提供全文） | EQ-021 |

The internal RTETS-5-C-50-16 performance trial keeps its proprietary source and is not claimed to be fully verified: the product test fixture, inspection machine and source document remain missing. EQ-021 supplies power only. No unverified profile is silently promoted to a verified execution profile.

## Equipment scope and source notes

### EQ-001 — 複合式環境試驗機 #A

技術規格／來源：沿用原台帳 -40～150°C、3°C/min、600 L。可供乾熱、低溫與溫度變化；未提供濕度能力，不配對濕熱試驗。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-002 — 耐塵環境試驗機 #B

技術規格／來源：依使用者改名及原資料粉塵5±2 g/m³整理為3～7 g/m³。這是低濃度粉塵設定；不得當成IEC60529之滑石粉裝填量。原ENV-600型號待人工核對；不再沿用溫控規格。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-003 — 複合式環境試驗機 #C

技術規格／來源：沿用原台帳 -70～180°C、5°C/min、1000 L；濕度能力未提供，不假定具濕控。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-004 — 耐水環境試驗機 #04

技術規格／來源：使用者已改名耐水設備，原-20～150°C與ENV-300屬舊環境箱資料，停止作為本設備溫度能力。12.5～100 L/min為Demo水噴射設計範圍，須確認泵、噴嘴、流量校驗後才能用於實體IEC60529試驗；未認定支援IPX6K。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-005 — 恆溫恆濕機 A

技術規格／來源：沿用原台帳 -40～150°C、20～98%RH、800 L；需核對溫濕度耦合包絡，不代表任意溫濕度組合均可達成。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-006 — 恆溫恆濕機 B

技術規格／來源：沿用原台帳 -40～150°C、20～98%RH、800 L；60±3°C/90±3%RH僅做數值範圍配對，實體須確認耦合包絡。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-007 — 恆溫恆濕機 C

技術規格／來源：沿用原台帳 -20～150°C、30～95%RH、400 L；低溫-20±2°C超出下界，禁止配對；濕熱須確認耦合包絡。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-008 — 恆溫恆濕機 D

技術規格／來源：沿用原台帳 -70～150°C、20～98%RH、1200 L；濕熱條件需確認耦合包絡。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-009 — 振動試驗機 #01

技術規格／來源：沿用原台帳5～2000 Hz、額定推力10kN、最大負載100kg；原結構化推力1～25N與文字不符，依原宣告修正為0～10000N。額定推力不可直接視為任意負載下的可用加速度；治具、位移與加速度包絡待驗證。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-010 — 振動試驗機 #02

技術規格／來源：沿用原台帳5～2500 Hz、20kN、200kg。未提供瞬態衝擊控制器及波形能力，不宣稱可做IEC60068-2-27；機械衝擊需委外或另行確認既有控制器。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-011 — 鹽霧試驗機 #01

技術規格／來源：原台帳35～60°C、600 L；為覆蓋NSS35±2°C，Demo控制包絡調校為33～60°C，低界擴充屬Demo設計值而非原廠資料。35°C為NSS選定條件。收集量、鹽濃度及pH屬程序/量測，不作成機台固定能力。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-012 — 加壓水箱

技術規格／來源：依使用者IPX6K項目綁定重新建立Demo加壓水路：0～1200kPa、0～100L/min；目標1000kPa/75L/min。這是Demo設計值，非原廠證明；原35～60°C/鹽霧文字不適用。須校驗壓力/流量並核對6.3mm噴嘴及距離，才可宣告ISO20653結果。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-013 — 拉力試驗機 #01

技術規格／來源：沿用原台帳5kN、0.1～500mm/min。可做拉伸及具相應治具的插入力/拔出力量測；經使用者授權新增自動插拔循環機構Demo配置：行程0～100mm、速率0.1～10次/min、程式計數1～100000次、往復驅動/失效停機/資料記錄、無人連續運轉安全保護。新增機構與連續運轉24h屬Demo設計能力，實體控制器、治具與安全驗證未提供，不當成既有設備原廠能力。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-014 — 防水試驗機 #01

技術規格／來源：沿用原台帳IPX5/IPX6 Demo配置、12.5～100L/min；無IPX6K所需加壓證明。依IEC60529核對各模式的噴嘴、流量、距離及受測表面積；不可與ISO20653之K等級互換。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-015 — ESD 試驗設備 #01

技術規格／來源：沿用原台帳接觸±8kV、空氣±15kV，分列不同參數避免混用。最高設定±30kV不代表接觸/空氣皆具30kV校驗能力；IEC61000-4-2與ISO10605的RC網路不可互換。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-016 — 冷熱衝擊機

技術規格／來源：沿用原台帳低溫槽-70°C/高溫槽200°C/100 L；修正誤填25～35°C及45～85%RH，取消無來源濕度能力。轉移時間與負載恢復能力仍須確認。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-017 — 耐候機

技術規格／來源：沿用原台帳UV光源、黑板35～85°C。光譜、燈管及輻照度未提供，故不填猜測上下限；本機僅作UV曝露示範，不宣稱可模擬IEC60068-2-5全光譜日照或氙燈。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-018 — 高溫爐

技術規格／來源：沿用原台帳室溫+10～250°C/250 L，移除誤填拉力0～50N。數值下界35°C僅為室溫25°C的Demo換算；實體每次須按環境溫度+10°C核對，不能保證低於此值。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-019 — 數位顯微鏡 #01

技術規格／來源：沿用原台帳20～200×及影像尺寸量測；倍率非尺寸精度，尺寸合格判定須另確認校正片、解析度及量測不確定度。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-020 — 防塵試驗箱 #01

技術規格／來源：沿用原台帳IEC60529 IP5X/IP6X Demo箱800 L、負壓可調。缺少負壓可控數值/粉塵循環資料，不捏造範圍；程序中記錄滑石粉裝填量與抽氣條件。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

### EQ-021 — 可程式直流電源／電壓變動試驗台

技術規格／來源：新增Demo設計：輸出0～60V、0～20A，功率上限600W；電壓×電流不得超過功率包絡，最大電壓與最大電流不能同時使用。具可程式緩升降/直流變動、限流保護、量測記錄的設計需求；尚無實體品牌/校驗資料。不具ISO7637瞬變脈衝、交流電源或負載吸收能力證據。
來源層級：原Demo台帳宣告或明列Demo設計假設；未取得原廠型錄/校驗報告，不作實體符合性證明。

## Behavioral checks

- All bounded condition tolerances must fit the selected equipment range. A 100±2°C requirement rejects equipment limited to 95°C or 100°C.
- Explicit device bindings survive display-name changes; typed capability checks still apply.
- Outsourced and manual equipment-free trials still require an enabled operator and valid calendar dates.
- The 250-hour humidity rule and 20-hour vibration rule stay fixed.
- A uniquely labelled total duration supports detailed dwell/transfer times without conflating them with total scheduling hours.
- Equipment U quotas remain abstract units and are never converted to chamber litres.
- Humidity/temperature coupling, force/velocity/power envelopes, UV spectrum and fixture suitability still need human physical validation.

Official reference lookup: [IEC catalog](https://webstore.iec.ch/en/catalogsearch/result/?q=60068), [ISO catalog](https://www.iso.org/search.html?q=20653).
