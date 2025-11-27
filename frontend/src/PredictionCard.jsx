import React from 'react';
import './PredictionCard.css';

const PredictionCard = ({ title, data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="prediction-card">
        <h3>{title}</h3>
        <p className="no-result">No significant phenomena predicted.</p>
      </div>
    );
  }

  const bestPrediction = data.reduce((max, current) => 
    (current.score > max.score ? current : max), data[0]
  );

  return (
    <div className="prediction-card">
      <h3>{title}</h3>
      <div className="best-prediction-highlight">
        <p className="level">{bestPrediction.level}</p>
        <p className="datetime">
          <strong>Best Time:</strong> {new Date(bestPrediction.datetime).toLocaleString()}
        </p>
        <p className="score">
          <strong>Score:</strong> {bestPrediction.score} / 100
        </p>
        <p className="reasons">
          <strong>Reason:</strong> {bestPrediction.reasons}
        </p>
      </div>
    </div>
  );
};

export default PredictionCard;