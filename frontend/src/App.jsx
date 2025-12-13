import { useState, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, LayersControl, useMapEvents } from 'react-leaflet';
import Draggable from 'react-draggable';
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

// --- New Tab-based Data Filtering Logic ---
function getCardsForSelectedDay(predictionData, selectedDayIndex) {
  if (!predictionData || !predictionData.daily_info || !predictionData.daily_info[selectedDayIndex]) {
    return [];
  }

  const selectedDay = predictionData.daily_info[selectedDayIndex];
  const selectedDate = selectedDay.date; // "YYYY-MM-DD"

  // Helper to filter hourly predictions for the selected date
  const filterHourlyData = (hourlyData) => {
    if (!hourlyData) return [];
    return hourlyData.filter(item => item.datetime.startsWith(selectedDate));
  };

  const cards = [
    { title: "🌇 火燒雲 (日出)", data: selectedDay.fire_cloud_sunrise ? [selectedDay.fire_cloud_sunrise] : [], key: 'sunrise' },
    { title: "🌇 火燒雲 (日落)", data: selectedDay.fire_cloud_sunset ? [selectedDay.fire_cloud_sunset] : [], key: 'sunset' },
    { title: "☁️ 雲海", data: filterHourlyData(predictionData.sea_of_clouds_hourly), key: 'clouds' },
    { title: "✨ 星空", data: filterHourlyData(predictionData.starry_night_hourly), key: 'stars' },
    { title: "⭕️ 大氣光學 (日/月暈)", data: filterHourlyData(predictionData.atmospheric_optics_hourly), key: 'optics' },
    { title: "🌈 琉璃雲", data: filterHourlyData(predictionData.iridescent_cloud_hourly), key: 'iridescent' }
  ];

  // Sort cards: those with data come first
  return cards.sort((a, b) => (b.data.length > 0) - (a.data.length > 0));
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
  const [selectedDayIndex, setSelectedDayIndex] = useState(0); // 0 for today, 1 for tomorrow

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
      .then(data => setAlt(data?.elevation?.[0] ? Math.round(data.elevation[0]) : 'N/A'))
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
      alert("Please ensure Latitude, Longitude, and Altitude are valid numbers.");
      return;
    }

    setIsLoading(true);
    setPredictionData(null);
    setSelectedDayIndex(0); // Reset to today on new fetch

    const url = `http://127.0.0.1:8000/predictions?lon=${newLon}&lat=${newLat}&alt=${newAlt}`;
    
    fetch(url)
      .then(response => {
        if (!response.ok) throw new Error('Network response was not ok');
        return response.json();
      })
      .then(data => setPredictionData(data))
      .catch(error => {
        console.error('Error fetching prediction:', error);
        alert('Failed to fetch prediction data. Is the backend server running?');
      })
      .finally(() => setIsLoading(false));
  };

  const sunInfo = predictionData?.daily_info?.[selectedDayIndex];
  const cardsForDay = getCardsForSelectedDay(predictionData, selectedDayIndex);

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
        <Draggable nodeRef={resultsRef} handle=".results-header" cancel=".collapse-button, .day-tabs" defaultPosition={{x: 24, y: 0}}>
          <div ref={resultsRef} className={`results-container ${predictionData ? 'visible' : ''} ${isResultsCollapsed ? 'collapsed' : ''}`}>
            <div className="results-header">
              <div className="results-header-top">
                <h3 className="results-title">📊 預測結果</h3>
                {sunInfo && (
                  <div className="sun-info">
                    <span>☀️ 日出: {sunInfo.sunrise.split(' ')[1]}</span>
                    <span>🌅 日落: {sunInfo.sunset.split(' ')[1]}</span>
                  </div>
                )}
                <button 
                  className="collapse-button"
                  onClick={() => setIsResultsCollapsed(!isResultsCollapsed)}
                  aria-label={isResultsCollapsed ? '展開' : '收合'}
                >
                  {isResultsCollapsed ? '▲' : '▼'}
                </button>
              </div>
              {predictionData?.daily_info && (
                <div className="day-tabs">
                  <button className={selectedDayIndex === 0 ? 'active' : ''} onClick={() => setSelectedDayIndex(0)}>今天</button>
                  <button className={selectedDayIndex === 1 ? 'active' : ''} onClick={() => setSelectedDayIndex(1)}>明天</button>
                </div>
              )}
            </div>
            
            <div className="results-content">
              {isLoading && <p>Loading results...</p>}
              {predictionData && (
                <div className="prediction-cards-container">
                  {cardsForDay.map((card) => (
                    <PredictionCard 
                      key={card.key}
                      title={card.title} 
                      data={card.data} 
                    />
                  ))}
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