import React from 'react';

function SchedulingMetrics({ result }) {
  if (!result || !result.metrics) {
    return null;
  }

  const { metrics, averages } = result;

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Scheduling Metrics</h2>
          <p className="card-subtitle">
            Computed by <code>calculateMetrics()</code> and <code>calculateAverages()</code> in C
          </p>
        </div>
        <span className="badge badge-terminated">Verified by C</span>
      </div>

      <div className="metric-strip">
        <div className="metric-box">
          <div className="metric-box-label">Avg Waiting Time</div>
          <div className="metric-box-value">{averages.avgWaitingTime.toFixed(2)} ms</div>
        </div>
        <div className="metric-box">
          <div className="metric-box-label">Avg Turnaround Time</div>
          <div className="metric-box-value">{averages.avgTurnaroundTime.toFixed(2)} ms</div>
        </div>
        <div className="metric-box">
          <div className="metric-box-label">Avg Response Time</div>
          <div className="metric-box-value">{averages.avgResponseTime.toFixed(2)} ms</div>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>PID</th>
              <th>Arrival</th>
              <th>Burst</th>
              <th>Priority</th>
              <th>Start</th>
              <th>Completion</th>
              <th>Turnaround</th>
              <th>Waiting</th>
              <th>Response</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((row) => (
              <tr key={row.processID}>
                <td>
                  <span className="pid-tag">P{row.processID}</span>
                </td>
                <td className="mono">{row.arrivalTime}</td>
                <td className="mono">{row.burstTime}</td>
                <td className="mono">{row.priority}</td>
                <td className="mono">{row.firstStartTime}</td>
                <td className="mono">{row.completionTime}</td>
                <td className="mono">{row.turnaroundTime}</td>
                <td className="mono">{row.waitingTime}</td>
                <td className="mono">{row.responseTime}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default SchedulingMetrics;
