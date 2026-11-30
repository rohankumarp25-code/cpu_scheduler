import React from 'react';

function SummaryCard({ label, value, hint, tone = 'blue', icon }) {
  return (
    <div className="card summary-card">
      <div>
        <div className="summary-label">{label}</div>
        <div className="summary-value">{value}</div>
        <div className="summary-hint">{hint}</div>
      </div>
      <div className={`summary-icon tone-${tone}`} aria-hidden="true">
        {icon}
      </div>
    </div>
  );
}

export default SummaryCard;
