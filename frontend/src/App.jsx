import { useState, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, LayersControl, useMapEvents } from 'react-leaflet';
import PredictionCard from './PredictionCard';
import Instructions from './Instructions';
import SearchControl from './SearchControl';
import './App.css';
import 'leaflet-geosearch/dist/geosearch.css';

// --- Map Components ---

function ChangeView({ center, zoom }) {
  const map = useMap();
  map.setView(center, zoom);
  return null;
}

function MapEvents({ onLocationSelected }) {
  useMapEvents({
    click(e) {
      onLocationSelected({ y: e.latlng.lat, x: e.latlng.lng });
    },
  });
  return null;
}

// --- Main App Component ---
function App() {
  const [lon, setLon] = useState('121.5654');
  const [lat, setLat] = useState('25.0330');
  const [alt, setAlt] = useState('10');
  
  const [mapPosition, setMapPosition] = useState([25.0330, 121.5654]);
  const [markerPosition, setMarkerPosition] = useState([25.0330, 121.5654]);
  const [predictionData, setPredictionData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingAlt, setIsFetchingAlt] = useState(false);

  const handleLocationSelected = useCallback((location) => {
    const newLat = location.y.toFixed(5);
    const newLon = location.x.toFixed(5);

    setLat(newLat);
    setLon(newLon);
    setMarkerPosition([location.y, location.x]);
    setMapPosition([location.y, location.x]);
    setAlt('Fetching...');
    setIsFetchingAlt(true);

    fetch(`https://api.open-meteo.com/v1/elevation?latitude=${newLat}&longitude=${newLon}`)
      .then(res => res.json())
      .then(data => {
        setAlt(data?.elevation?.[0] ? Math.round(data.elevation[0]) : 'N/A');
      })
      .catch(error => {
        console.error("Error fetching altitude:", error);
        setAlt('Error');
      })
      .finally(() => setIsFetchingAlt(false));
  }, []);

  // --- Restored Prediction Fetching Logic ---
  const handleFetchPrediction = () => {
    const newLat = parseFloat(lat);
    const newLon = parseFloat(lon);
    const newAlt = parseFloat(alt);
    if (isNaN(newLat) || isNaN(newLon) || isNaN(newAlt)) {
      alert("Please ensure Latitude, Longitude, and Altitude are valid numbers before getting a prediction.");
      return;
    }

    setIsLoading(true);
    setPredictionData(null);

    const url = `http://127.0.0.1:8000/predictions?lon=${newLon}&lat=${newLat}&alt=${newAlt}`;
    
    fetch(url)
      .then(response => {
        if (!response.ok) throw new Error('Network response was not ok');
        return response.json();
      })
      .then(data => {
        setPredictionData(data);
      })
      .catch(error => {
        console.error('Error fetching prediction:', error);
        alert('Failed to fetch prediction data. Is the backend server running?');
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  return (
    <div className="App">
      <div className="sidebar">
        <header className="App-header"><h1>Photo Weather Helper</h1></header>
        <Instructions />
        <div className="input-form">
          <h2>Select Location</h2>
          <p style={{fontSize: '0.9rem', color: '#6c757d', marginTop: '-10px', marginBottom: '20px'}}>
            Use the search bar or click on the map to select a location.
          </p>
          <div className="input-group"><label htmlFor="lat">Latitude</label><input id="lat" type="text" value={lat} onChange={(e) => setLat(e.target.value)} /></div>
          <div className="input-group"><label htmlFor="lon">Longitude</label><input id="lon" type="text" value={lon} onChange={(e) => setLon(e.target.value)} /></div>
          <div className="input-group"><label htmlFor="alt">Altitude (meters)</label><input id="alt" type="text" value={alt} onChange={(e) => setAlt(e.target.value)} readOnly={isFetchingAlt} /></div>
          <button onClick={handleFetchPrediction} className="submit-button" disabled={isLoading || isFetchingAlt}>
            {isLoading ? 'Loading...' : 'Get Prediction'}
          </button>
        </div>
        <div className="results-container">
          {isLoading && <p>Loading results...</p>}
          {predictionData && (
            <>
              <PredictionCard title="🌇 火燒雲 (日落)" data={predictionData.sunset_glow_hourly ? [predictionData.fire_cloud_sunset] : []} />
              <PredictionCard title="☁️ 雲海" data={predictionData.sea_of_clouds_hourly} />
              <PredictionCard title="✨ 星空" data={predictionData.starry_night_hourly} />
              <PredictionCard title="⭕️ 大氣光學 (日/月��)" data={predictionData.atmospheric_optics_hourly} />
              <PredictionCard title="🌈 琉璃雲" data={predictionData.iridescent_cloud_hourly} />
            </>
          )}
        </div>
      </div>
      <div className="map-panel">
        <MapContainer center={mapPosition} zoom={8} style={{ height: '100%', width: '100%' }}>
          <SearchControl onLocationSelected={handleLocationSelected} />
          <ChangeView center={mapPosition} zoom={8} />
          <MapEvents onLocationSelected={handleLocationSelected} />
          <LayersControl position="topright">
            <LayersControl.BaseLayer checked name="Dark Mode"><TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" /></LayersControl.BaseLayer>
            <LayersControl.BaseLayer name="Street Map"><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /></LayersControl.BaseLayer>
            <LayersControl.Overlay checked name="Night Lights (NASA)"><TileLayer url="https://map1.vis.earthdata.nasa.gov/wmts-webmerc/VIIRS_CityLights_2012/default/2012-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg" maxZoom={8} opacity={0.6} /></LayersControl.Overlay>
          </LayersControl>
          {markerPosition && <Marker position={markerPosition}><Popup>Lat: {lat}, Lon: {lon}</Popup></Marker>}
        </MapContainer>
      </div>
    </div>
  );
}

export default App;