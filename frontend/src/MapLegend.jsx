import React from 'react';
import './MapLegend.css';

const bortleScale = [
  { class: '1', color: '#000000', quality: 'Excellent Dark Sky' },
  { class: '2', color: '#000050', quality: 'Typical Truly Dark Sky' },
  { class: '3', color: '#0000ff', quality: 'Rural Sky' },
  { class: '4', color: '#009a00', quality: 'Rural/Suburban Transition' },
  { class: '4.5', color: '#69ff00', quality: 'Suburban Sky' },
  { class: '5', color: '#ffff00', quality: 'Suburban Sky' },
  { class: '6', color: '#ff9a00', quality: 'Bright Suburban Sky' },
  { class: '7', color: '#ff0000', quality: 'Suburban/Urban Transition' },
  { class: '8', color: '#ff0000', quality: 'City Sky' },
  { class: '9', color: '#ffffff', quality: 'Inner-City Sky' },
];

const MapLegend = () => {
  return (
    <div className="leaflet-bottom leaflet-left">
      <div className="leaflet-control leaflet-bar map-legend">
        <h4>Light Pollution (Bortle Scale)</h4>
        <ul>
          {bortleScale.map((item) => (
            <li key={item.class}>
              <span className="legend-color" style={{ backgroundColor: item.color }}></span>
              <strong>Class {item.class}:</strong> {item.quality}
            </li>
          ))}
        </ul>
        <p className="legend-note">Lower Bortle class (e.g., 1-3) is best for astrophotography.</p>
      </div>
    </div>
  );
};

export default MapLegend;