import React, { useState } from 'react';
import './PredictionCard.css';

const PredictionCard = ({ title, data, time }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  if (!data || data.length === 0) {
    return (
      <div className={`prediction-card ${isCollapsed ? 'collapsed' : ''}`}>
        <h3 onClick={toggleCollapse}>
          {title}
          <span className="toggle-icon">▼</span>
        </h3>
        {!isCollapsed && (
          <p className="no-result">No significant phenomena predicted.</p>
        )}
      </div>
    );
  }

  let bestPrediction = data.reduce((max, current) => 
    (current.score > max.score ? current : max), data[0]
  );

  if (time) {
    const currentDate = new Date(data[0].datetime);
    currentDate.setHours(time);
    const selectedTime = currentDate.getTime();
    const prediction = data.find(d => new Date(d.datetime).getTime() === selectedTime);
    if (prediction) {
      bestPrediction = prediction;
    }
  }

  return (
    <div className={`prediction-card ${isCollapsed ? 'collapsed' : ''} ${time && bestPrediction.score > 0 ? 'highlighted' : ''}`} data-level={bestPrediction.level}>
      <h3 onClick={toggleCollapse}>
        {title}
        <span className="toggle-icon">▼</span>
      </h3>
      {!isCollapsed && (
        <div className="best-prediction-highlight">
          <p className="level">{bestPrediction.level}</p>
          <div className="prediction-info-row">
            <div className="prediction-info-item">
              <p className="datetime">
                <strong>時間:</strong> {new Date(bestPrediction.datetime).toLocaleString('zh-TW', {
                  month: 'numeric',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>
            <div className="prediction-info-item">
              <p className="score">
                <strong>分數:</strong> {bestPrediction.score}/100
              </p>
            </div>
          </div>
          <p className="reasons">
            <strong>原因:</strong> {bestPrediction.reasons}
          </p>
        </div>
      )}
    </div>
  );
};

export default PredictionCard;