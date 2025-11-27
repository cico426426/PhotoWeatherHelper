import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { GeoSearchControl, OpenStreetMapProvider } from 'leaflet-geosearch';
import { searchTaiwanLandmarks } from './TaiwanSearchProvider';
import 'leaflet-geosearch/dist/geosearch.css';

// 自定義台灣搜尋提供商
class TaiwanSearchProvider extends OpenStreetMapProvider {
  async search({ query }) {
    // 1. 先搜尋預定義的台灣地標
    const landmarkResults = searchTaiwanLandmarks(query);
    if (landmarkResults.length > 0) {
      return landmarkResults;
    }

    // 2. 如果沒有地標結果，使用 OSM 搜尋但加上台灣關鍵字
    const taiwanQuery = `${query} 台灣`;
    return await super.search({ query: taiwanQuery });
  }
}

const SearchControl = ({ onLocationSelected }) => {
  const map = useMap();

  useEffect(() => {
    const provider = new TaiwanSearchProvider({
      params: {
        'accept-language': 'zh-TW,zh;q=0.9,en;q=0.8',
        countrycodes: 'tw',
        bounded: 1,
        viewbox: '119.3,21.9,122.0,25.3',
        addressdetails: 1,
        limit: 8,
      },
    });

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
      onLocationSelected(e.location);
    };

    map.on('geosearch/showlocation', onResult);

    return () => {
      map.removeControl(searchControl);
      map.off('geosearch/showlocation', onResult);
    };
  }, [map, onLocationSelected]);

  return null;
};

export default SearchControl;