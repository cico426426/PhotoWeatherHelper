# 前端重構設計文件

## 概述

本設計文件描述了台灣攝影天氣預測應用的完整前端重構方案。基於現有問題分析，我們將採用現代化的 React 架構，重點解決搜尋功能不穩定、中文輸入法支援、UI/UX 一致性和效能問題。

## 架構設計

### 整體架構

```
src/
├── components/           # 可重用組件
│   ├── common/          # 通用組件
│   │   ├── Button/
│   │   ├── Input/
│   │   └── LoadingSpinner/
│   ├── map/             # 地圖相關組件
│   │   ├── MapContainer/
│   │   ├── SearchControl/
│   │   └── LocationMarker/
│   └── prediction/      # 預測相關組件
│       ├── PredictionCard/
│       ├── PredictionGrid/
│       └── ResultsPanel/
├── hooks/               # 自定義 Hooks
│   ├── useLocationSearch.js
│   ├── usePredictionData.js
│   └── useInputMethod.js
├── services/            # API 和外部服務
│   ├── weatherAPI.js
│   ├── geocodingAPI.js
│   └── taiwanSearchService.js
├── utils/               # 工具函數
│   ├── coordinates.js
│   ├── inputValidation.js
│   └── errorHandling.js
├── styles/              # 樣式系統
│   ├── globals.css
│   ├── variables.css
│   └── components/
└── App.jsx              # 主應用組件
```

### 狀態管理策略

採用 React 18+ 的現代狀態管理模式：
- **本地狀態**: 使用 `useState` 和 `useReducer`
- **全域狀態**: 使用 Context API + useReducer
- **伺服器狀態**: 自定義 hooks 處理 API 調用
- **表單狀態**: 專用的表單處理 hooks

## 組件和介面設計

### 1. 搜尋系統重構

#### SearchControl 組件
```javascript
// 新的搜尋控制組件架構
const SearchControl = {
  // 支援中文輸入法的搜尋框
  SearchInput: {
    // 處理 compositionstart/compositionend 事件
    // 防抖搜尋 (300ms)
    // 鍵盤導航支援
  },
  
  // 台灣地點搜尋服務
  TaiwanSearchService: {
    // 預定義地標優先
    // OSM 備用搜尋
    // 地理邊界過濾
  },
  
  // 搜尋結果顯示
  SearchResults: {
    // 虛擬滾動優化
    // 鍵盤選擇支援
    // 無障礙功能
  }
}
```

#### 中文輸入法支援
- **Composition Events**: 正確處理 `compositionstart`, `compositionupdate`, `compositionend`
- **Input Method Editor (IME)**: 支援注音、倉頡、拼音等輸入法
- **字符處理**: 避免在組字過程中觸發搜尋

### 2. 地圖整合優化

#### MapContainer 組件
```javascript
const MapContainer = {
  // 地圖核心
  LeafletMap: {
    // 懶載入地圖圖層
    // 效能優化的標記管理
    // 平滑動畫過渡
  },
  
  // 位置選擇
  LocationSelector: {
    // 點擊事件處理
    // 拖拽支援
    // 座標驗證
  },
  
  // 圖層控制
  LayerControl: {
    // 動態圖層載入
    // 錯誤處理和備用方案
    // 使用者偏好記憶
  }
}
```

### 3. 預測資料呈現

#### PredictionGrid 組件
```javascript
const PredictionGrid = {
  // 響應式網格佈局
  ResponsiveGrid: {
    // CSS Grid + Flexbox
    // 行動裝置優化
    // 動態卡片大小
  },
  
  // 資料視覺化
  DataVisualization: {
    // 圖表組件整合
    // 顏色編碼系統
    // 互動式工具提示
  },
  
  // 載入狀態
  LoadingStates: {
    // 骨架屏載入
    // 漸進式資料載入
    // 錯誤邊界處理
  }
}
```

## 資料模型

### 位置資料模型
```javascript
interface LocationData {
  coordinates: {
    latitude: number;
    longitude: number;
    altitude: number;
  };
  address: {
    name: string;
    district: string;
    city: string;
    country: string;
  };
  metadata: {
    source: 'user_click' | 'search' | 'geolocation';
    timestamp: Date;
    accuracy?: number;
  };
}
```

### 預測資料模型
```javascript
interface PredictionData {
  location: LocationData;
  predictions: {
    sunset_glow: PredictionItem[];
    sea_of_clouds: PredictionItem[];
    starry_night: PredictionItem[];
    atmospheric_optics: PredictionItem[];
    iridescent_cloud: PredictionItem[];
  };
  metadata: {
    generated_at: Date;
    model_version: string;
    confidence_score: number;
  };
}

interface PredictionItem {
  datetime: Date;
  level: 'low' | 'medium' | 'high' | 'excellent';
  score: number;
  reasons: string[];
  weather_conditions: WeatherConditions;
}
```

### 搜尋結果模型
```javascript
interface SearchResult {
  id: string;
  name: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  type: 'landmark' | 'city' | 'mountain' | 'park';
  source: 'taiwan_landmarks' | 'osm' | 'custom';
  relevance_score: number;
}
```

## 錯誤處理策略

### 1. 錯誤邊界 (Error Boundaries)
```javascript
// 全域錯誤邊界
<ErrorBoundary fallback={<ErrorFallback />}>
  <App />
</ErrorBoundary>

// 組件級錯誤邊界
<SearchErrorBoundary>
  <SearchControl />
</SearchErrorBoundary>
```

### 2. API 錯誤處理
- **網路錯誤**: 自動重試機制 (指數退避)
- **伺服器錯誤**: 友好的錯誤訊息
- **超時處理**: 可配置的超時時間
- **離線支援**: 快取機制和離線提示

### 3. 輸入驗證
- **座標驗證**: 台灣地區範圍檢查
- **搜尋輸入**: 防止 XSS 和注入攻擊
- **表單驗證**: 即時驗證和錯誤提示

## 測試策略

### 1. 單元測試
- **組件測試**: React Testing Library
- **Hook 測試**: 自定義 hook 的獨立測試
- **工具函數**: 純函數的完整覆蓋

### 2. 整合測試
- **API 整合**: Mock 服務測試
- **地圖整合**: Leaflet 互動測試
- **搜尋流程**: 端到端搜尋測試

### 3. 使用者體驗測試
- **中文輸入**: 各種輸入法測試
- **響應式設計**: 多裝置測試
- **無障礙功能**: WCAG 2.1 合規性

## 效能優化

### 1. 程式碼分割
```javascript
// 路由層級分割
const MapView = lazy(() => import('./components/MapView'));
const PredictionView = lazy(() => import('./components/PredictionView'));

// 組件層級分割
const HeavyChart = lazy(() => import('./components/HeavyChart'));
```

### 2. 資料載入優化
- **懶載入**: 按需載入地圖圖層和組件
- **快取策略**: 智能快取搜尋結果和預測資料
- **預載入**: 預測使用者可能需要的資料

### 3. 渲染優化
- **虛擬化**: 大量搜尋結果的虛擬滾動
- **記憶化**: React.memo 和 useMemo 的策略性使用
- **防抖節流**: 搜尋和地圖互動的優化

## 視覺設計系統

### 1. 配色方案 (明亮現代風格)

#### 主要配色
```css
:root {
  /* 主色調 - 清新藍綠色系 */
  --primary-50: #f0fdfa;
  --primary-100: #ccfbf1;
  --primary-200: #99f6e4;
  --primary-300: #5eead4;
  --primary-400: #2dd4bf;
  --primary-500: #14b8a6;  /* 主色 */
  --primary-600: #0d9488;
  --primary-700: #0f766e;
  --primary-800: #115e59;
  --primary-900: #134e4a;

  /* 輔助色 - 溫暖橙色 */
  --accent-50: #fff7ed;
  --accent-100: #ffedd5;
  --accent-200: #fed7aa;
  --accent-300: #fdba74;
  --accent-400: #fb923c;
  --accent-500: #f97316;  /* 輔助色 */
  --accent-600: #ea580c;
  --accent-700: #c2410c;

  /* 中性色 - 溫暖灰色 */
  --neutral-50: #fafaf9;
  --neutral-100: #f5f5f4;
  --neutral-200: #e7e5e4;
  --neutral-300: #d6d3d1;
  --neutral-400: #a8a29e;
  --neutral-500: #78716c;
  --neutral-600: #57534e;
  --neutral-700: #44403c;
  --neutral-800: #292524;
  --neutral-900: #1c1917;

  /* 語義色彩 */
  --success: #10b981;
  --warning: #f59e0b;
  --error: #ef4444;
  --info: #3b82f6;
}
```

#### 背景和表面
```css
:root {
  /* 明亮背景系統 */
  --bg-primary: linear-gradient(135deg, #f0fdfa 0%, #e6fffa 50%, #ccfbf1 100%);
  --bg-secondary: #ffffff;
  --bg-tertiary: #fafaf9;
  --bg-card: rgba(255, 255, 255, 0.8);
  --bg-overlay: rgba(255, 255, 255, 0.95);
  
  /* 玻璃效果 */
  --glass-bg: rgba(255, 255, 255, 0.25);
  --glass-border: rgba(255, 255, 255, 0.18);
  --glass-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37);
  --glass-backdrop: blur(8px);
}
```

### 2. 字體系統

#### 字體層級
```css
:root {
  /* 字體家族 */
  --font-primary: 'Inter', 'Noto Sans TC', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: 'JetBrains Mono', 'Fira Code', monospace;
  
  /* 字體大小 */
  --text-xs: 0.75rem;    /* 12px */
  --text-sm: 0.875rem;   /* 14px */
  --text-base: 1rem;     /* 16px */
  --text-lg: 1.125rem;   /* 18px */
  --text-xl: 1.25rem;    /* 20px */
  --text-2xl: 1.5rem;    /* 24px */
  --text-3xl: 1.875rem;  /* 30px */
  --text-4xl: 2.25rem;   /* 36px */
  
  /* 字重 */
  --font-light: 300;
  --font-normal: 400;
  --font-medium: 500;
  --font-semibold: 600;
  --font-bold: 700;
  
  /* 行高 */
  --leading-tight: 1.25;
  --leading-normal: 1.5;
  --leading-relaxed: 1.75;
}
```

### 3. 間距和佈局系統

#### 間距系統
```css
:root {
  /* 8px 基礎間距系統 */
  --space-1: 0.25rem;   /* 4px */
  --space-2: 0.5rem;    /* 8px */
  --space-3: 0.75rem;   /* 12px */
  --space-4: 1rem;      /* 16px */
  --space-5: 1.25rem;   /* 20px */
  --space-6: 1.5rem;    /* 24px */
  --space-8: 2rem;      /* 32px */
  --space-10: 2.5rem;   /* 40px */
  --space-12: 3rem;     /* 48px */
  --space-16: 4rem;     /* 64px */
  --space-20: 5rem;     /* 80px */
  
  /* 圓角 */
  --radius-sm: 0.375rem;  /* 6px */
  --radius-md: 0.5rem;    /* 8px */
  --radius-lg: 0.75rem;   /* 12px */
  --radius-xl: 1rem;      /* 16px */
  --radius-2xl: 1.5rem;   /* 24px */
  --radius-full: 9999px;
}
```

### 4. 組件視覺設計

#### 按鈕設計
```css
/* 主要按鈕 */
.btn-primary {
  background: linear-gradient(135deg, var(--primary-500), var(--primary-600));
  color: white;
  border: none;
  border-radius: var(--radius-lg);
  padding: var(--space-3) var(--space-6);
  font-weight: var(--font-semibold);
  box-shadow: 0 4px 14px 0 rgba(20, 184, 166, 0.39);
  transition: all 0.2s ease;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px 0 rgba(20, 184, 166, 0.5);
}

/* 次要按鈕 */
.btn-secondary {
  background: var(--bg-card);
  color: var(--primary-600);
  border: 2px solid var(--primary-200);
  backdrop-filter: var(--glass-backdrop);
}
```

#### 卡片設計
```css
.card {
  background: var(--bg-card);
  backdrop-filter: var(--glass-backdrop);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-2xl);
  box-shadow: var(--glass-shadow);
  padding: var(--space-6);
  transition: all 0.3s ease;
}

.card:hover {
  transform: translateY(-4px);
  box-shadow: 0 20px 40px 0 rgba(31, 38, 135, 0.2);
}
```

#### 輸入框設計
```css
.input {
  background: rgba(255, 255, 255, 0.9);
  border: 2px solid var(--primary-100);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  font-size: var(--text-base);
  transition: all 0.2s ease;
}

.input:focus {
  outline: none;
  border-color: var(--primary-400);
  box-shadow: 0 0 0 4px rgba(20, 184, 166, 0.1);
  background: rgba(255, 255, 255, 1);
}
```

### 5. 動畫和過渡效果

#### 微互動動畫
```css
/* 載入動畫 */
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* 懸停效果 */
.hover-lift {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.hover-lift:hover {
  transform: translateY(-2px);
}
```

### 6. 響應式設計

#### 斷點系統
```css
:root {
  --breakpoint-sm: 640px;
  --breakpoint-md: 768px;
  --breakpoint-lg: 1024px;
  --breakpoint-xl: 1280px;
  --breakpoint-2xl: 1536px;
}

/* 行動優先設計 */
@media (min-width: 768px) {
  .container {
    max-width: 768px;
  }
}

@media (min-width: 1024px) {
  .container {
    max-width: 1024px;
  }
}
```

### 7. 深色模式支援

#### 深色主題配色
```css
[data-theme="dark"] {
  --bg-primary: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%);
  --bg-secondary: #1e293b;
  --bg-tertiary: #334155;
  --bg-card: rgba(30, 41, 59, 0.8);
  --text-primary: #f1f5f9;
  --text-secondary: #cbd5e1;
}
```

## 無障礙功能

### 1. 鍵盤導航
- **Tab 順序**: 邏輯的焦點流動
- **快捷鍵**: 常用功能的鍵盤快捷鍵
- **焦點管理**: 動態內容的焦點處理

### 2. 螢幕閱讀器支援
- **ARIA 標籤**: 完整的 ARIA 屬性
- **語義化 HTML**: 正確的 HTML 結構
- **動態內容**: 狀態變化的通知

### 3. 視覺輔助
- **高對比模式**: 可切換的高對比主題
- **字體大小**: 可調整的字體大小
- **顏色編碼**: 不依賴顏色的資訊傳達

## 國際化支援

### 1. 多語言架構
```javascript
// i18n 結構
const translations = {
  'zh-TW': {
    search: {
      placeholder: '搜尋台灣地點...',
      noResults: '找不到相關地點',
    },
    prediction: {
      sunset: '火燒雲',
      clouds: '雲海',
    }
  },
  'en-US': {
    search: {
      placeholder: 'Search Taiwan locations...',
      noResults: 'No locations found',
    }
  }
};
```

### 2. 地區化功能
- **日期時間**: 本地化的日期時間格式
- **數字格式**: 座標和數值的本地化顯示
- **文化適應**: 台灣使用習慣的介面設計