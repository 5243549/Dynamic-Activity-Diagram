# Hybrid Swimlane-Aware Sugiyama 智慧初始排版演算法說明

本文件說明 `public/js/layout-engine.js` 如何針對「含多條泳道、大量節點、分支與迴圈的有向活動圖」自動計算最佳泳道排列、節點座標與正交箭頭路徑。

## 1. 六大目標與量化指標對應

| 作業要求目標 | 量化診斷指標 (`computeMetrics`) | 負責演算法階段 |
| :--- | :--- | :--- |
| **流程方向**（由上往下） | `upwardEdges`（僅迴圈邊向上，正向邊 100% 向下） | Step 1–2（去迴圈與最長路徑分層） |
| **泳道順序**（減少長跨距與交叉） | `laneSpan`、`crossings` | Step 4（聯合泳道搜尋與左至右流向偏置） |
| **箭頭交叉**（盡可能減少） | `crossings`、`collinearOverlaps = 0` | Step 4、Step 5、Step 7 |
| **節點位置**（相關節點靠近） | `totalEdgeLength` | Step 2（邊長平衡）、Step 6（PAV 保序迴歸） |
| **節點間距**（零重疊、不擁擠） | `nodeOverlaps = 0`、`nodesOutsideLane = 0` | Step 2（擁擠度平手決策）、Step 6 |
| **箭頭路徑**（少彎曲、不穿節點） | `bends`、`edgeNodeIntersections = 0` | Step 6（雙重拉直）、Step 7（拓撲軌道＋A\* 避障） |

---

## 2. 八階段演算法管線

1. **圖形分析與去除迴圈（Cycle Removal）**
   - 優先從 `type = initial` 起點出發，其次為入度 0 節點，若遇無起點強連通迴圈則採用 Eades–Lin–Smyth 啟發式（最小 `inDeg - outDeg`）挑選進入點執行 DFS，將指向堆疊中祖先的邊標記為回邊（`isBackEdge = true`）並於分層階段暫時反轉，確保主流程嚴格由上往下。
2. **擁擠度感知分層（Congestion-Aware Layer Assignment）**
   - 先以拓撲最長路徑取得可行初始層，再執行 24 輪類 Network-Simplex 局部最佳化縮短總邊跨度；當移動節點不影響總邊跨度（`inDeg == outDeg`）時，選擇該泳道單層節點數最少（最低 `congestion`）的層級，避免單一泳道橫向過度膨脹。
3. **長邊切割（Long-Edge Splitting）**
   - 跨越超過一層的正向邊於中間層插入虛擬節點（Dummy Nodes），並挑選起終點泳道中較不擁擠的一側放置虛擬鏈。
4. **泳道順序與交叉聯合最佳化（Joint Swimlane Ordering，`k ≥ 2`）**
   - 對 `2 ≤ k ≤ 8` 以 Heap's Algorithm 窮舉排列（鏡像剪枝並自動選取左至右最佳流向），對 `k > 8` 採用多起點貪婪＋Insertion Local Search＋**2-opt 區段反轉**。
   - 篩選前段候選排列，逐一執行完整交叉最小化，以綜合目標函數評分：
     `score(π) = crossings(π) + 0.45 · spanCost(π) + 0.12 · backwardFlow(π) + 0.06 · startBias(π) + 0.001 · inputInversions(π)`
   - 最後對最佳解進行 3 輪相鄰泳道交換爬山法微調。
5. **真實泳道座標帶交叉最小化（Lane-Band Crossing Reduction）**
   - 以每條泳道固定的水平座標帶計算 `0.7 × 重心 + 0.3 × 中位數`（消除空泳道造成的索引拉力失真），搭配 **Fenwick Tree `O(E log V)`** 反序數計算與同泳道相鄰交換（Transpose），交替上下掃描收斂。
6. **PAV 保序迴歸座標指定與雙重拉直（Coordinate Assignment & Straightening）**
   - 依中英文寬度自動斷行計算節點尺寸，並為含迴圈泳道預留側邊返回裕度。
   - 將每層同泳道群組轉為加權保序迴歸（Isotonic Regression），以 **Pool-Adjacent-Violators（PAV）** 在 `O(n)` 求得精確最佳解，最後執行 `straightenChains` 與 `straighten` 拉直長邊與相鄰節點。
7. **雙模正交繞線（Forward Track Assignment ＋ Loop Side-Port A\* Routing）**
   - **正向邊**：於層間通道建立上下衝突有向圖，以拓撲排序配置水平軌道（`assignTracks`），保證不穿過任何節點且消除可避免的轉角交叉。
   - **迴圈邊（`isBackEdge`）**：配置未佔用的側邊連接埠（`left` / `right`），透過帶共線重疊懲罰的稀疏正交網格 **A\* 避障繞線器**向上繞回目標節點側邊，徹底解決傳統反轉點序列在決策菱形頂端產生的共線重疊問題。
8. **互動編輯即時重繞**
   - 使用者拖曳節點或重排泳道時，未鎖定的連線（`manual = false`）即時執行 A\* 避障正交重繞；使用者手動調整過的連線（`manual = true`）則鎖定保留所有自訂控制點並維持端點垂直銜接。
