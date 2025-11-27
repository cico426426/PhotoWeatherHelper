// 台灣常見地點的預定義資料
const TAIWAN_LANDMARKS = {
  // 山岳
  '玉山': { lat: 23.4703, lng: 120.9572, name: '玉山主峰' },
  '阿里山': { lat: 23.5109, lng: 120.8133, name: '阿里山國家森林遊樂區' },
  '合歡山': { lat: 24.1420, lng: 121.2720, name: '合歡山' },
  '雪山': { lat: 24.3847, lng: 121.2308, name: '雪山主峰' },
  '大屯山': { lat: 25.1825, lng: 121.5292, name: '大屯山' },
  '七星山': { lat: 25.1705, lng: 121.5581, name: '七星山' },
  
  // 國家公園
  '太魯閣': { lat: 24.1939, lng: 121.6211, name: '太魯閣國家公園' },
  '墾丁': { lat: 22.0081, lng: 120.7364, name: '墾丁國家公園' },
  '陽明山': { lat: 25.1825, lng: 121.5292, name: '陽明山國家公園' },
  
  // 城市
  '台北': { lat: 25.0330, lng: 121.5654, name: '台北市' },
  '台中': { lat: 24.1477, lng: 120.6736, name: '台中市' },
  '台南': { lat: 22.9999, lng: 120.2269, name: '台南市' },
  '高雄': { lat: 22.6273, lng: 120.3014, name: '高雄市' },
  '花蓮': { lat: 23.9739, lng: 121.6015, name: '花蓮市' },
  '台東': { lat: 22.7972, lng: 121.1713, name: '台東市' },
  
  // 景點
  '日月潭': { lat: 23.8561, lng: 120.9155, name: '日月潭' },
  '清境農場': { lat: 24.0618, lng: 121.1622, name: '清境農場' },
  '九份': { lat: 25.1095, lng: 121.8456, name: '九份老街' },
  '野柳': { lat: 25.2094, lng: 121.6895, name: '野柳地質公園' },
  '綠島': { lat: 22.6741, lng: 121.4894, name: '綠島' },
  '蘭嶼': { lat: 22.0370, lng: 121.5547, name: '蘭嶼' },
};

// 搜尋台灣地點的函數
export function searchTaiwanLandmarks(query) {
  const results = [];
  const searchTerm = query.trim(); // 不轉小寫，保持中文
  
  console.log('搜尋台灣地標:', searchTerm); // 除錯用
  
  // 搜尋預定義地點 - 支援中文搜尋
  for (const [key, location] of Object.entries(TAIWAN_LANDMARKS)) {
    if (key.includes(searchTerm) || 
        location.name.includes(searchTerm) ||
        key.toLowerCase().includes(searchTerm.toLowerCase()) ||
        location.name.toLowerCase().includes(searchTerm.toLowerCase())) {
      console.log('找到地標:', key, location); // 除錯用
      results.push({
        x: location.lng,
        y: location.lat,
        label: location.name,
        bounds: null,
        raw: location
      });
    }
  }
  
  console.log('地標搜尋結果:', results); // 除錯用
  return results;
}

// 檢查是否為台灣地區的座標
export function isInTaiwan(lat, lng) {
  return lat >= 21.9 && lat <= 25.3 && lng >= 119.3 && lng <= 122.0;
}