import { useState, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, LayersControl, useMapEvents } from 'react-leaflet';
import Draggable from 'react-draggable';
import Slider from 'rc-slider';
import PredictionCard from './PredictionCard';
import Instructions from './Instructions';
import SearchControl from './SearchControl';
import BortleLayer from './BortleLayer';
import MapLegend from './MapLegend';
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

// --- Prediction Sorting Logic ---
function calculateContentScore(predictionData) {
  if (!predictionData || !Array.isArray(predictionData) || predictionData.length === 0) {
    return 0;
  }
  
  let score = 0;
  const prediction = Array.isArray(predictionData) ? predictionData[0] : predictionData;
  
  if (prediction?.level) score += 4;
  if (prediction?.datetime) score += 3;
  if (prediction?.score !== undefined && prediction?.score !== null) score += 2;
  if (prediction?.reasons) score += 1;
  
  return score;
}

function sortPredictionCards(predictionData) {
  const cards = [
    { title: "🌇 火燒雲 (日出)", data: predictionData.fire_cloud_sunrise || [], key: 'sunrise' },
    { title: "🌇 火燒雲 (日落)", data: predictionData.fire_cloud_sunset || [], key: 'sunset' },
    { title: "☁️ 雲海", data: predictionData.sea_of_clouds_hourly || [], key: 'clouds' },
    { title: "✨ 星空", data: predictionData.starry_night_hourly || [], key: 'stars' },
    { title: "⭕️ 大氣光學 (日/月暈)", data: predictionData.atmospheric_optics_hourly || [], key: 'optics' },
    { title: "🌈 琉璃雲", data: predictionData.iridescent_cloud_hourly || [], key: 'iridescent' }
  ];
  
  return cards.sort((a, b) => {
    const scoreA = calculateContentScore(a.data);
    const scoreB = calculateContentScore(b.data);
    return scoreB - scoreA;
  });
}

// --- Main App Component ---
function App() {
  const [lon, setLon] = useState('121.5654');
  const [lat, setLat] = useState('25.0330');
  const [alt, setAlt] = useState('10');
  
  const [mapPosition, setMapPosition] = useState([23.5, 121]);
  const [markerPosition, setMarkerPosition] = useState([25.0330, 121.5654]);
  const [predictionData, setPredictionData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingAlt, setIsFetchingAlt] = useState(false);
  const [isResultsCollapsed, setIsResultsCollapsed] = useState(false);
  const [time, setTime] = useState(null);

  const resultsRef = useRef(null);

  const handleLocationSelected = useCallback((location) => {
    const newLat = location.y.toFixed(5);
    const newLon = location.x.toFixed(5);

    setLat(newLat);
    setLon(newLon);
    setMarkerPosition([location.y, location.x]);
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
  
  const marks = {};
  if (predictionData) {
    const dates = predictionData.sunrise.map(s => s.split(' ')[0]);
    dates.forEach((date, i) => {
      if (i === 0) {
        marks[i * 24] = ` ${date}`;
      } else if (i === dates.length - 1) {
        marks[i * 24] = `${date} `;
      } else {
        marks[i * 24] = date;
      }
      marks[i * 24 + 6] = '06:00';
      marks[i * 24 + 12] = '12:00';
      marks[i * 24 + 18] = '18:00';
    });
  }

  return (
    <div className="App">
      <div className="sidebar">
        <header className="App-header"><h1>Photo Weather Helper</h1></header>
        <Instructions />
        <div className="input-form">
          <h2>Select Location</h2>
          <p>Use the search bar or click on the map to select a location.</p>
          <div className="input-group"><label htmlFor="lat">Latitude</label><input id="lat" type="text" value={lat} onChange={(e) => setLat(e.target.value)} /></div>
          <div className="input-group"><label htmlFor="lon">Longitude</label><input id="lon" type="text" value={lon} onChange={(e) => setLon(e.target.value)} /></div>
          <div className="input-group"><label htmlFor="alt">Altitude (meters)</label><input id="alt" type="text" value={alt} onChange={(e) => setAlt(e.target.value)} readOnly={isFetchingAlt} /></div>
          <button onClick={handleFetchPrediction} className="submit-button" disabled={isLoading || isFetchingAlt}>
            {isLoading ? 'Loading...' : 'Get Prediction'}
          </button>
        </div>
      </div>
      
      <div className="map-panel">
        <MapContainer center={mapPosition} zoom={7} style={{ height: '100%', width: '100%' }}>
          <SearchControl onLocationSelected={handleLocationSelected} />
          <ChangeView center={mapPosition} zoom={7} />
          <MapEvents onLocationSelected={handleLocationSelected} />
          <LayersControl position="topright">
            <LayersControl.BaseLayer checked name="Dark Mode"><TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution='&copy; OpenStreetMap &copy; CARTO' /></LayersControl.BaseLayer>
            <LayersControl.BaseLayer name="Street Map"><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap' /></LayersControl.BaseLayer>
          </LayersControl>
          <BortleLayer opacity={0.8} />
          <MapLegend />
          {markerPosition && <Marker position={markerPosition}><Popup>Lat: {lat}, Lon: {lon}</Popup></Marker>}
        </MapContainer>
        <Draggable nodeRef={resultsRef} handle=".results-header" cancel=".collapse-button" defaultPosition={{x: 24, y: 0}}>
          <div ref={resultsRef} className={`results-container ${predictionData ? 'visible' : ''} ${isResultsCollapsed ? 'collapsed' : ''}`}>
            <div className="results-header">
              <h3 className="results-title">📊 預測結果</h3>
              {predictionData && predictionData.sunrise && predictionData.sunrise.length > 0 && (
                <div className="sun-info">
                  <span>☀️ 日出: {predictionData.sunrise[0].split(' ')[1]}</span>
                  <span>🌅 日落: {predictionData.sunset[0].split(' ')[1]}</span>
                </div>
              )}
              <button 
                className="collapse-button"
                onClick={() => setIsResultsCollapsed(!isResultsCollapsed)}
                aria-label={isResultsCollapsed ? '展開結果面板' : '收合結果面板'}
              >
                {isResultsCollapsed ? '▲' : '▼'}
              </button>
            </div>
            
            <div className="results-content">
              {isLoading && <p>Loading results...</p>}
              {predictionData && (
                <div className="prediction-controls">
                  {predictionData.sunrise && predictionData.sunrise.length > 0 && (
                    <div className="slider-container">
                      <Slider
                        min={0}
                        max={24 * (predictionData.sunrise.length - 1)}
                        defaultValue={0}
                        marks={marks}
                        step={6}
                        onChange={val => setTime(val)}
                      />
                    </div>
                  )}
                  <div className="prediction-cards-container">
                    {sortPredictionCards(predictionData).map((card) => (
                      <PredictionCard 
                        key={card.key}
                        title={card.title} 
                        data={card.data} 
                        time={time}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </Draggable>
      </div>
    </div>
  );
}

export default App;