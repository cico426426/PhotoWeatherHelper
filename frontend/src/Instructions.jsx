import React, { useState } from 'react';
import './Instructions.css';

const Instructions = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="instructions-container">
      <button onClick={() => setIsOpen(!isOpen)} className="instructions-toggle">
        {isOpen ? 'Hide Instructions' : 'Show Instructions'}
      </button>
      {isOpen && (
        <div className="instructions-content">
          <h4>How to Use</h4>
          <p>
            <strong>1. Select a Location:</strong><br />
            Manually enter coordinates or click on the map (coming soon).
          </p>
          <p>
            <strong>2. Get Predictions:</strong><br />
            Click the "Get Prediction" button to fetch the forecasts.
          </p>
          <h4>Understanding the Predictions</h4>
          <ul>
            <li><strong>Sunset Glow:</strong> Predicts the chance of a colorful sunset.</li>
            <li><strong>Sea of Clouds:</strong> Predicts clouds below your viewpoint.</li>
            <li><strong>Starry Night:</strong> Forecasts star visibility based on clouds.</li>
            <li><strong>Atmospheric Optics:</strong> Predicts halos around the sun/moon.</li>
          </ul>
        </div>
      )}
    </div>
  );
};

export default Instructions;