import axios from 'axios';

// 台灣 TGOS GEOCODER API 的 URL (政府開放的免費服務)
const TGOS_API_URL = 'https://gis.t-road.gov.tw/api/Address/Query';

// 搜尋台灣地點的函數 - 現在會呼叫 TGOS API
export async function searchTaiwanLandmarks(query) {
  const searchTerm = query.trim();
  if (searchTerm.length < 2) {
    return []; // 避免搜尋太短的字詞
  }
  
  console.log('透過 TGOS API 搜尋:', searchTerm);

  try {
    const response = await axios.get(TGOS_API_URL, {
      params: {
        method: 'Query',
        keyword: searchTerm,
        type: 'fuzzy', // 模糊搜尋
        crs: 'EPSG:4326', // WGS84 經緯度格式
        page: 1,
        pagesize: 10 // 最多返回 10 筆結果
      }
    });

    if (response.data && response.data.AddressList && response.data.AddressList.length > 0) {
      const results = response.data.AddressList.map(item => ({
        x: parseFloat(item.Lon), // 經度
        y: parseFloat(item.Lat), // 緯度
        label: item.Address, // 完整地址作為標籤
        bounds: null,
        raw: item
      }));
      console.log('TGOS API 搜尋結果:', results);
      return results;
    } else {
      console.log('TGOS API 無結果');
      return [];
    }
  } catch (error) {
    console.error('TGOS API 請求失敗:', error);
    return []; // 發生錯誤時返回空陣列
  }
}

// 檢查是否為台灣地區的座標
export function isInTaiwan(lat, lng) {
  return lat >= 21.9 && lat <= 25.3 && lng >= 119.3 && lng <= 122.0;
}