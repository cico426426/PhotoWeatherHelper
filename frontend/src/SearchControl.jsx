import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { GeoSearchControl, OpenStreetMapProvider } from 'leaflet-geosearch';
import { searchTaiwanLandmarks } from './TaiwanSearchProvider';
import 'leaflet-geosearch/dist/geosearch.css';

// 自定義台灣搜尋提供商
class CustomTaiwanSearchProvider {
  async search({ query }) {
    // 直接使用更新後的 searchTaiwanLandmarks 函數，它會回傳 Promise
    return await searchTaiwanLandmarks(query);
  }

  // leaflet-geosearch 需要的 `getParamString` 方法，即使我們不用
  getParamString(params) {
    return new OpenStreetMapProvider().getParamString(params);
  }
}

const SearchControl = ({ onLocationSelected }) => {
  const map = useMap();

  useEffect(() => {
    // 移除 OpenStreetMapProvider 的複雜參數，因為我們的 API 不需要它們
    const provider = new CustomTaiwanSearchProvider();

    const searchControl = new GeoSearchControl({
      provider: provider,
      style: 'bar',
      showMarker: false,
      autoClose: true,
      searchLabel: '搜尋台灣地點 (例: 玉山、阿里山)...',
      notFoundMessage: '找不到該地點，請嘗試其他關鍵字',
      maxMarkers: 1,
      retainZoomLevel: false,
      animateZoom: true,
      autoComplete: true,
      autoCompleteDelay: 300,
    });

    map.addControl(searchControl);

    const onResult = (e) => {
      // e.location 結構為 { x, y, label, raw }
      onLocationSelected(e.location);
    };

    map.on('geosearch/showlocation', onResult);

    // 清理函數
    return () => {
      map.removeControl(searchControl);
      map.off('geoseosearch/showlocation', onResult); // 修正事件名稱
    };
  }, [map, onLocationSelected]);

  return null;
};

export default SearchControl;