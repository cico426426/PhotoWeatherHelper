import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import './MapLegend.css'; // We will create this CSS file

const MapLegend = () => {
  const map = useMap();

  useEffect(() => {
    const legend = L.control({ position: 'bottomright' });

    legend.onAdd = function () {
      const div = L.DomUtil.create('div', 'info legend');
      div.innerHTML = `
        <strong>Simulated Bortle Scale</strong><br>
        <div class="legend-item"><div class="color-box" style="background:rgba(0,50,255,0.8)"></div> Blue Zone (Good for stargazing)</div>
        <div class="legend-item"><div class="color-box" style="background:rgba(0,250,0,0.8)"></div> Green Zone (Milky Way visible)</div>
        <div class="legend-item"><div class="color-box" style="background:rgba(255,255,0,0.8)"></div> Yellow Zone (Suburban sky)</div>
        <div class="legend-item"><div class="color-box" style="background:rgba(255,140,0,0.8)"></div> Orange Zone (Bright suburban)</div>
        <div class="legend-item"><div class="color-box" style="background:rgba(255,0,0,0.8)"></div> Red Zone (City sky)</div>
        <div style="font-size:11px; color:#aaa; margin-top:5px;">*Rendered from NASA VIIRS data</div>
      `;
      return div;
    };

    legend.addTo(map);

    // Cleanup function to remove the legend when the component unmounts
    return () => {
      legend.remove();
    };
  }, [map]); // Rerun if map instance changes

  return null; // This component does not render anything itself
};

export default MapLegend;
