# 排版品質基準實測（Verified Benchmark）

以下為整合版引擎（`public/js/layout-engine.js`）於瀏覽器自動化驗證器（`public/test-runner.html`）對 6 組實務活動圖範例（泳道順序皆刻意打亂）之實測數據：

| 範例名稱 | Naive 交叉數 | Smart 交叉數 | 共線重疊數 | 穿過節點數 | Naive 跨泳道距離 | Smart 跨泳道距離 | 自動推導最佳泳道順序 | 耗時 (ms) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | ---: |
| `order-fulfilment` | 3 | **0** | **0** | **0** | 19 | **15** | `warehouse → customer → sales → finance` | 0.7 |
| `loan-application` | 3 | **0** | **0** | **0** | 27 | **14** | `applicant → clerk → manager → credit` | 0.7 |
| `order-incident` | 0 | **0** | **0** | **0** | 28 | **23** | `customer → billing → warehouse → shipping → support` | 0.4 |
| `itg-protocol` | 3 | **1** | **0** | **0** | 16 | **10** | `client → broker → worker_b → worker_a` | 0.6 |
| `release-pipeline` | 5 | **0** | **0** | **0** | 16 | **14** | `product → ops → qa → eng` | 0.5 |
| `small` (雙泳道) | 0 | **0** | **0** | **0** | 3 | **3** | `a (Student) → b (System)` | < 0.2 |

## 關鍵驗證結果
- **17 / 17 項自動化測試 100% 通過**：涵蓋 6 組手作實務圖與 4 組 30～100 節點隨機壓力測試圖。
- **硬限制 100% 滿足**：所有測試圖皆達成 `節點重疊 = 0`、`節點超出泳道 = 0`、`箭頭穿過無關節點 = 0`、`箭頭共線重疊 = 0` 及 100% 正交線段。
- **雙專案缺陷全數根除**：
  1. `loan-application` 決策菱形迴圈邊共線重疊由舊版 `1` 降至 **`0`**，且交叉數維持 **`0`**。
  2. `small` 雙泳道輸入 `[System, Student]` 自動矯正為 **`Student → System`**（起始泳道置左）。
  3. 作業說明書格式（無 `sourcePort` 但含 `waypoints`）與舊版 `swimlanes / points` 格式皆可 100% 無損還原，不重跑自動排版。
