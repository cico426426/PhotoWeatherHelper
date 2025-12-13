import React, { useState } from 'react';
import './PredictionCard.css';

// Helper to determine if the date is today or tomorrow
const getDayLabel = (dateString) => {
  const date = new Date(dateString);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);

  if (date.toDateString() === today.toDateString()) {
    return '今天';
  } else if (date.toDateString() === tomorrow.toDateString()) {
    return '明天';
  } else {
    // Fallback for other dates
    return date.toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' });
  }
};

const PredictionCard = ({ title, data }) => {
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
          <p className="no-result">沒有觀測到顯著現象</p>
        )}
      </div>
    );
  }

  // Find the best prediction to determine the overall card level/color
  const bestPrediction = data.reduce((max, current) => 
    (current.score > max.score ? current : max), data[0]
  );

  return (
    <div className={`prediction-card ${isCollapsed ? 'collapsed' : ''}`} data-level={bestPrediction.level}>
      <h3 onClick={toggleCollapse}>
        {title}
        <span className="toggle-icon">▼</span>
      </h3>
      {!isCollapsed && (
        <div className="prediction-list">
          {data.map((prediction, index) => (
            <div key={index} className="prediction-item" data-level={prediction.level}>
              <p className="level">{prediction.level}</p>
              <div className="prediction-info-row">
                <div className="prediction-info-item">
                  <p className="datetime">
                    <strong>時間:</strong> 
                    <span className="day-label">{getDayLabel(prediction.datetime)}</span>
                    {new Date(prediction.datetime).toLocaleString('zh-TW', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                <div className="prediction-info-item">
                  <p className="score">
                    <strong>分數:</strong> {prediction.score}/100
                  </p>
                </div>
              </div>
              <p className="reasons">
                <strong>原因:</strong> {prediction.reasons}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PredictionCard;