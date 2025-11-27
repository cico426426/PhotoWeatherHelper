import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { GeoSearchControl, EsriProvider } from 'leaflet-geosearch'; // Import EsriProvider
import 'leaflet-geosearch/dist/geosearch.css';

const SearchControl = ({ onLocationSelected }) => {
  const map = useMap();

  useEffect(() => {
    // Use the Esri provider instead of OpenStreetMap
    const provider = new EsriProvider();

    const searchControl = new GeoSearchControl({
      provider: provider,
      style: 'bar',
      showMarker: false,
      autoClose: true,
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