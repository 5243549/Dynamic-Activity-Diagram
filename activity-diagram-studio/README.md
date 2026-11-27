# Activity Diagram Studio — 活動圖自動排版與互動式編輯系統（整合最終版）

本專案整合並強化了兩套候選系統的核心優勢，針對「UML Activity Diagram 智慧初始排版、互動式編輯與排版持久化」三大作業成果提供零外部套件依賴的完整解決方案：

| 作業成果 | 核心實作重點 | 主要檔案 |
| :--- | :--- | :--- |
| **1. Smart Layout Engine** | 混合強化版泳道感知 Sugiyama 演算法：Eades 啟發式去迴圈、擁擠度感知分層、**`k ≥ 2` 泳道順序與流向聯合最佳化**、泳道座標帶（`0.7 重心 + 0.3 中位數`）＋ Fenwick Tree 交叉最小化、PAV 座標迴歸與拉直、**正向拓撲軌道 ＋ 迴圈專屬側邊避障繞線** | `public/js/layout-engine.js` |
| **2. Interactive Diagram Editor** | 節點跨泳道拖曳與磁吸對齊、泳道殘影重排與寬度調整、側欄泳道清單、**方形線段平移把手 ＋ 圓形轉折點雙擊移除**、即時 A\* 避障繞線、150 步復原／重做、UML／純矩形模式一鍵切換 | `public/js/editor.js`、`public/index.html` |
| **3. Layout Persistence** | 雙軌儲存（瀏覽器 `localStorage` ＋ 選配 Node/Python 伺服器 `data/*.json`）及 JSON/SVG 匯出入；重新開啟時 **100% 還原節點座標、泳道順序與控制點，絕不重新自動排版** | `public/js/model.js`、`public/js/storage.js`、`server.js`、`server.py` |

演算法細節請見 **[docs/algorithm.md](docs/algorithm.md)**。

---

## 快速開始（三種執行方式任選其一）

### 方式一：免安裝伺服器（最簡單，直接雙擊開啟）
直接以 Chrome / Edge / Firefox 開啟：
- **互動式編輯器**：`public/index.html`
- **內建自動化測試與量化實驗報告**：`public/test-runner.html`

在此模式下，所有排版、編輯、匯入／貼上 JSON、匯出 JSON/SVG 與 `localStorage` 儲存還原皆可完整離線運作。

### 方式二：使用 Node.js 啟動（Node ≥ 18，零第三方套件）
```bash
npm start
# 開啟 http://127.0.0.1:8080/ ，存檔同步寫入 ./data/<名稱>.json

npm test       # 執行自動化單元測試
npm run bench  # 執行 30 ~ 150 節點量化基準測試
node tools/layout-cli.js samples/order-fulfilment.json -o out.json --svg out.svg
```

### 方式三：使用 Python 啟動（Python ≥ 3.8，零第三方套件）
```bash
python server.py --port 8080
# 開啟 http://127.0.0.1:8080/ ，與 server.js 共用完全相同的 ./data/*.json REST API
```

### 方式四：Windows 原生免安裝啟動（不需安裝 Node 或 Python）
```powershell
powershell -ExecutionPolicy Bypass -File .\start-server.ps1 -Port 8080
# 開啟 http://127.0.0.1:8080/ ，同樣支援 ./data/*.json 伺服器檔案讀寫
```

---

## 跨組輸入與儲存格式相容性

`ActivityModel.prepare()` 自動辨識三種載入情境：
1. **完全無座標（其他組產生的邏輯活動圖）** → 自動執行 **Smart Initial Placement**。
2. **所有節點皆有 `x`、`y`（已儲存過的排版檔）** → **100% 無損還原**（包含無埠位之純 `waypoints` 自動反推連接埠），絕不重跑自動排版。
3. **部分節點有座標（增量修改圖）** → 保留既有節點位置，僅為新增節點尋找無重疊空位。

同時原生相容多種欄位命名：
- 泳道：`lanes` / `swimlanes` / `partitions`
- 節點：`nodes` / `activities`（泳道欄位支援 `lane` / `swimlane` / `laneId` / `partition`）
- 連線：`edges` / `flows` / `transitions`（端點支援 `from`/`to` 或 `source`/`target`，控制點支援 `waypoints` 或 `points`）
- 其他組附加的自訂屬性（例如 `itgRef`）在排版與存檔後皆會原封不動保留。
