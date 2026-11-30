import React from 'react';
import { getProcessColor } from '../constants/algorithms';

function GanttChart({ result }) {
  if (!result || !result.gantt || result.gantt.length === 0) {
    return null;
  }

  const { algorithm, timeQuantum, gantt, averages } = result;
  const totalDuration = gantt[gantt.length - 1].endTime || 1;

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Gantt Chart</h2>
          <p className="card-subtitle">
            Algorithm: <strong>{algorithm}</strong>
            {algorithm === 'RR' && timeQuantum ? ` (Time Quantum = ${timeQuantum} ms)` : ''} — Total Time:{' '}
            <span className="mono">{averages.totalDuration} ms</span> | CPU Utilization:{' '}
            <span className="mono">{averages.cpuUtilization.toFixed(1)}%</span> | Context Switches:{' '}
            <span className="mono">{averages.contextSwitches}</span>
          </p>
        </div>
        <span className="badge badge-terminated">C Engine Output</span>
      </div>

      <div className="gantt-track" role="region" aria-label="CPU execution Gantt timeline">
        {gantt.map((entry, index) => {
          const duration = entry.endTime - entry.startTime;
          const widthPercent = (duration / totalDuration) * 100;
          const isIdle = entry.isIdle || entry.processID === -1;
          const bgColor = getProcessColor(entry.processID);

          return (
            <div
              key={`${entry.processID}-${entry.startTime}-${index}`}
              className="gantt-block-wrapper"
              style={{ flex: `${Math.max(widthPercent, 4)} 0 auto` }}
            >
              <div
                className={`gantt-block ${isIdle ? 'gantt-idle' : ''}`}
                style={isIdle ? undefined : { backgroundColor: bgColor }}
                title={`${isIdle ? 'IDLE' : `P${entry.processID}`}: ${entry.startTime} → ${entry.endTime} (${duration} ms)`}
              >
                <span>{isIdle ? 'IDLE' : `P${entry.processID}`}</span>
                <span className="gantt-duration">{duration}ms</span>
              </div>
              <div className="gantt-times">
                <span>{entry.startTime}</span>
                {index === gantt.length - 1 && <span>{entry.endTime}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default GanttChart;
