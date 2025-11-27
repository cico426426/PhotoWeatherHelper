# 搜尋框優化設計文件

## 概述

本設計文件詳細說明了地點搜尋框的視覺和功能優化方案。目標是創建一個現代化、響應式且用戶友好的搜尋介面，提升整體用戶體驗。

## 架構

### 組件結構
```
SearchControl (React Component)
├── Enhanced GeoSearchControl (Leaflet Plugin)
├── Custom CSS Styling
└── Event Handlers
```

### 技術棧
- **前端框架**: React 19.2.0
- **地圖庫**: React-Leaflet 5.0.0 + Leaflet 1.9.4
- **搜尋服務**: leaflet-geosearch 4.2.2 (EsriProvider)
- **樣式**: CSS3 with CSS Variables

## 組件和介面

### 1. SearchControl 組件

#### 主要功能
- 整合 Leaflet GeoSearchControl
- 自定義樣式和行為
- 事件處理和錯誤管理
- 響應式設計支援

#### 介面設計
```javascript
interface SearchControlProps {
  onLocationSelected: (location: {x: number, y: number}) => void;
}
```

### 2. 視覺設計規範

#### 尺寸規格
- **桌面版寬度**: 400px (符合需求 1.1)
- **桌面版高度**: 50px (符合需求 1.2)
- **平板版寬度**: 320px (符合需求 4.2)
- **手機版寬度**: 280px (符合需求 4.3)

#### 視覺元素
- **圓角**: 12px border-radius (符合需求 1.3)
- **陰影**: 0 4px 20px rgba(0,0,0,0.15) (符合需求 1.4)
- **邊框**: 2px solid #e1e5e9
- **背景**: #ffffff

#### 顏色方案
```css
:root {
  --search-primary: #007bff;
  --search-hover: #0056b3;
  --search-focus: #80bdff;
  --search-border: #e1e5e9;
  --search-shadow: rgba(0,0,0,0.15);
  --search-text: #495057;
  --search-placeholder: #6c757d;
}
```

### 3. 互動設計

#### 狀態管理
- **預設狀態**: 顯示搜尋圖示和佔位符文字
- **聚焦狀態**: 邊框顏色變化和陰影增強 (符合需求 5.1)
- **輸入狀態**: 即時視覺回饋 (符合需求 5.2)
- **結果狀態**: 顯示搜尋結果列表

#### 使用者互動流程
1. 使用者看到搜尋框和提示文字 (符合需求 2.1)
2. 點擊搜尋框進入聚焦狀態 (符合需求 5.1)
3. 輸入文字觸發自動完成 (符合需求 5.2)
4. 按 Enter 或選擇結果執行搜尋 (符合需求 5.3)
5. 清空輸入框隱藏結果 (符合需求 5.4)

## 資料模型

### 搜尋結果資料結構
```javascript
interface SearchResult {
  x: number;        // 經度
  y: number;        // 緯度
  label: string;    // 地點名稱
  bounds: [         // 邊界座標
    [number, number], 
    [number, number]
  ];
  raw: object;      // 原始資料
}
```

### 配置選項
```javascript
interface SearchConfig {
  provider: EsriProvider;
  style: 'bar';
  showMarker: false;
  autoClose: true;
  searchLabel: '搜尋地點...';
  notFoundMessage: '找不到該地點';
  maxMarkers: 1;
  autoComplete: true;
  autoCompleteDelay: 250;
}
```

## 錯誤處理

### 錯誤類型和處理策略

#### 1. 網路錯誤
- **處理方式**: 顯示友好的錯誤訊息
- **用戶體驗**: 提供重試選項
- **日誌記錄**: 記錄到控制台

#### 2. 搜尋無結果
- **處理方式**: 顯示「找不到該地點」訊息
- **用戶體驗**: 建議修改搜尋關鍵字
- **替代方案**: 提供手動點擊地圖選點

#### 3. 服務不可用
- **處理方式**: 降級到基本功能
- **用戶體驗**: 保持地圖點擊功能可用
- **通知機制**: 適當的用戶提示

## 測試策略

### 1. 單元測試
- SearchControl 組件渲染測試
- 事件處理函數測試
- 錯誤處理邏輯測試

### 2. 整合測試
- 與 Leaflet 地圖的整合
- 搜尋服務 API 整合
- 響應式行為測試

### 3. 視覺測試
- 不同螢幕尺寸的顯示效果
- 互動狀態的視覺回饋
- 跨瀏覽器相容性

### 4. 用戶體驗測試
- 搜尋流程的完整性
- 鍵盤導航支援
- 無障礙功能測試

## 響應式設計

### 斷點設計
```css
/* 桌面版 (>= 1024px) */
.enhanced-search {
  width: 400px;
  height: 50px;
}

/* 平板版 (768px - 1023px) */
@media (max-width: 1023px) {
  .enhanced-search {
    width: 320px;
    height: 48px;
  }
}

/* 手機版 (< 768px) */
@media (max-width: 767px) {
  .enhanced-search {
    width: 280px;
    height: 44px;
    left: 10px;
    top: 10px;
  }
}
```

### 適應性調整
- **字體大小**: 根據螢幕尺寸調整
- **間距**: 在小螢幕上減少內邊距
- **位置**: 在手機上調整搜尋框位置避免遮擋

## 性能優化

### 1. 搜尋優化
- **防抖動**: 250ms 延遲避免過度請求
- **結果快取**: 快取最近的搜尋結果
- **請求取消**: 新搜尋時取消舊請求

### 2. 渲染優化
- **CSS 變數**: 使用 CSS 自定義屬性
- **硬體加速**: 使用 transform 和 opacity
- **重繪最小化**: 避免不必要的樣式重計算

### 3. 記憶體管理
- **事件清理**: 組件卸載時清理事件監聽器
- **控制項移除**: 正確移除 Leaflet 控制項
- **參考清理**: 避免記憶體洩漏

## 無障礙設計

### 鍵盤導航
- **Tab 鍵**: 可以 Tab 到搜尋框
- **Enter 鍵**: 執行搜尋或選擇結果
- **Escape 鍵**: 關閉搜尋結果
- **方向鍵**: 在結果列表中導航

### 螢幕閱讀器支援
- **ARIA 標籤**: 適當的 aria-label 和 role
- **語義化 HTML**: 使用正確的 HTML 元素
- **狀態通知**: 搜尋狀態的語音提示

### 視覺輔助
- **對比度**: 符合 WCAG 2.1 AA 標準
- **焦點指示**: 清楚的焦點視覺提示
- **文字大小**: 支援瀏覽器縮放

## 實作細節

### CSS 類別結構
```css
.enhanced-search {
  /* 主容器樣式 */
}

.enhanced-search .geosearch-form {
  /* 表單容器樣式 */
}

.enhanced-search .geosearch-input {
  /* 輸入框樣式 */
}

.enhanced-search .results {
  /* 結果列表樣式 */
}

.enhanced-search .results > * {
  /* 結果項目樣式 */
}
```

### 動畫效果
- **淡入淡出**: 搜尋結果的顯示/隱藏
- **平滑過渡**: 狀態變化的過渡效果
- **微互動**: 懸停和點擊的回饋動畫

## 瀏覽器相容性

### 支援的瀏覽器
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### 降級策略
- **CSS Grid**: 使用 Flexbox 作為後備
- **CSS 變數**: 提供靜態值後備
- **現代 JS**: 使用 Babel 轉譯

## 部署考量

### 資源載入
- **CSS 預載入**: 關鍵樣式的預載入
- **字體優化**: 使用系統字體堆疊
- **圖示優化**: 使用 SVG 圖示

### 快取策略
- **靜態資源**: 長期快取 CSS/JS
- **API 回應**: 適當的快取標頭
- **服務工作者**: 離線功能支援

## 預測卡片設計

### 卡片尺寸規範

#### 基本尺寸 (符合需求 6.1, 6.2)
- **最小寬度**: 320px
- **推薦寬度**: 350px
- **最大寬度**: 400px
- **高度**: 自適應內容，最小 200px
- **卡片間距**: 16px

#### 響應式調整
```css
/* 桌面版 */
.prediction-card {
  width: 350px;
  min-height: 200px;
}

/* 平板版 */
@media (max-width: 1023px) {
  .prediction-card {
    width: 320px;
    min-height: 180px;
  }
}

/* 手機版 */
@media (max-width: 767px) {
  .prediction-card {
    width: 280px;
    min-height: 160px;
  }
}
```

### 內容排列設計 (符合需求 7)

#### 資訊優先級排序
1. **預測等級** - 最重要，顯示在頂部
2. **預測時間** - 次重要，緊接在等級下方
3. **預測分數** - 第三重要
4. **預測原因** - 詳細資訊，顯示在底部

#### 卡片內容結構
```html
<div class="prediction-card">
  <div class="prediction-header">
    <h3 class="prediction-title">預測類型</h3>
  </div>
  <div class="prediction-content">
    <div class="prediction-level">等級資訊</div>
    <div class="prediction-datetime">時間資訊</div>
    <div class="prediction-score">分數資訊</div>
    <div class="prediction-reasons">原因說明</div>
  </div>
</div>
```

### 卡片排序邏輯 (符合需求 6.3, 7.3)

#### 顯示優先級
1. **有完整預測資料的卡片** - 優先顯示
2. **有部分預測資料的卡片** - 次要顯示
3. **無預測資料或空白卡片** - 最後顯示

#### 排序實現
```javascript
const sortPredictions = (predictions) => {
  return predictions.sort((a, b) => {
    // 計算內容完整度分數
    const scoreA = calculateContentScore(a);
    const scoreB = calculateContentScore(b);
    return scoreB - scoreA; // 降序排列
  });
};

const calculateContentScore = (prediction) => {
  let score = 0;
  if (prediction.level) score += 4;
  if (prediction.datetime) score += 3;
  if (prediction.score) score += 2;
  if (prediction.reasons) score += 1;
  return score;
};
```

### 視覺層次設計 (符合需求 6.4, 7.4)

#### 文字層次
```css
.prediction-level {
  font-size: 1.2rem;
  font-weight: 700;
  color: #2d3748;
  margin-bottom: 12px;
}

.prediction-datetime {
  font-size: 1rem;
  font-weight: 600;
  color: #4a5568;
  margin-bottom: 8px;
}

.prediction-score {
  font-size: 0.95rem;
  font-weight: 500;
  color: #4a5568;
  margin-bottom: 8px;
}

.prediction-reasons {
  font-size: 0.9rem;
  color: #718096;
  line-height: 1.5;
}
```

#### 間距和佈局
- **卡片內邊距**: 24px
- **元素間距**: 8-12px 根據重要性
- **標題下邊距**: 16px
- **內容區塊間距**: 12px

### 水平滾動容器設計 (符合需求 6.5)

#### 容器規範
```css
.predictions-container {
  display: flex;
  overflow-x: auto;
  gap: 16px;
  padding: 20px;
  scroll-behavior: smooth;
}

.predictions-container::-webkit-scrollbar {
  height: 8px;
}

.predictions-container::-webkit-scrollbar-track {
  background: #f1f5f9;
  border-radius: 4px;
}

.predictions-container::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}
```

#### 卡片在容器中的行為
- **固定寬度**: 防止卡片被壓縮
- **一致間距**: 所有卡片保持相同間距
- **平滑滾動**: 支援鍵盤和滑鼠滾動

### 空狀態設計

#### 無預測資料時
```css
.no-prediction {
  width: 320px;
  min-height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f8fafc;
  border: 2px dashed #e2e8f0;
  border-radius: 8px;
  color: #718096;
  font-style: italic;
}
```

這個設計確保了所有需求的完整實現，同時提供了現代化、高性能且無障礙的用戶體驗。預測卡片的改進將大幅提升用戶查看預測資訊的體驗。