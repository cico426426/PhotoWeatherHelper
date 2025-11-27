import { GridLayer } from 'leaflet';
import { createLayerComponent } from '@react-leaflet/core';
import L from 'leaflet';

// ============================================================
//  核心技術：將 Leaflet Canvas 圖層邏輯封裝
// ============================================================
const BortleGridLayer = GridLayer.extend({
    createTile: function(coords, done) {
        const tile = L.DomUtil.create('canvas', 'leaflet-tile');
        const size = this.getTileSize();
        tile.width = size.x;
        tile.height = size.y;
        
        const ctx = tile.getContext('2d');
        const img = new Image();
        
        // 解決跨域畫布污染問題 (CORS)
        img.crossOrigin = "Anonymous";

        // 使用 NASA GIBS 的 WMTS 服務 (VIIRS CityLights 2012)
        const nasaUrl = `https://map1.vis.earthdata.nasa.gov/wmts-webmerc/VIIRS_CityLights_2012/default/2012-03-14/GoogleMapsCompatible_Level8/${coords.z}/${coords.y}/${coords.x}.jpg`;

        img.src = nasaUrl;

        img.onload = () => {
            // 1. 將圖片畫到 Canvas 上
            ctx.drawImage(img, 0, 0);
            
            // 2. 獲取像素數據
            try {
                const imageData = ctx.getImageData(0, 0, size.x, size.y);
                const data = imageData.data;

                // 3. 遍歷每個像素進行上色 (Pixel Manipulation)
                for (let i = 0; i < data.length; i += 4) {
                    const brightness = data[i]; // 灰階圖 R=G=B, 取 R 即可

                    if (brightness < 10) {
                        data[i+3] = 0; // Bortle 1-2 (極暗/黑區) -> 透明
                    } 
                    else if (brightness < 30) {
                        // Bortle 3 (鄉村/藍區)
                        data[i] = 0; data[i+1] = 50; data[i+2] = 255; // Blue
                        data[i+3] = 120; // Alpha
                    }
                    else if (brightness < 70) {
                        // Bortle 4 (郊區過渡/綠區)
                        data[i] = 0; data[i+1] = 255; data[i+2] = 0; // Green
                        data[i+3] = 120;
                    }
                    else if (brightness < 120) {
                        // Bortle 5-6 (郊區/黃區)
                        data[i] = 255; data[i+1] = 255; data[i+2] = 0; // Yellow
                        data[i+3] = 140;
                    }
                    else if (brightness < 180) {
                        // Bortle 7 (市郊/橘區)
                        data[i] = 255; data[i+1] = 140; data[i+2] = 0; // Orange
                        data[i+3] = 150;
                    }
                    else {
                        // Bortle 8-9 (市中心/紅區)
                        data[i] = 255; data[i+1] = 0; data[i+2] = 0; // Red
                        data[i+3] = 160;
                    }
                }
                
                // 4. 將處理後的數據放回 Canvas
                ctx.putImageData(imageData, 0, 0);
                
            } catch (e) {
                console.warn("Canvas rendering failed due to CORS or empty image.", e);
            }

            done(null, tile);
        };

        img.onerror = function() {
            // 圖片載入失敗，回傳一個空的 tile
            done(null, tile);
        };

        return tile;
    }
});

// ============================================================
//  React-Leaflet 整合
// ============================================================
// 創建一個 React 元件來使用上面的 Leaflet 圖層
const createBortleLayer = (props, context) => {
    // 將 pane 指定為 'overlayPane'，確保它在底圖之上
    const instance = new BortleGridLayer({ ...props, pane: 'overlayPane' });
    return { instance, context };
};

// 更新圖層的函數 (如果 props 改變)
const updateBortleLayer = (instance, props, prevProps) => {
    if (prevProps.opacity !== props.opacity) {
        instance.setOpacity(props.opacity);
    }
};

// 使用 react-leaflet 的 createLayerComponent 來建立最終的元件
const BortleLayer = createLayerComponent(createBortleLayer, updateBortleLayer);

export default BortleLayer;
