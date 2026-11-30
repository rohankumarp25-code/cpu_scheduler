import React, { useState } from 'react';

const ALGO_LABELS = {
  FCFS: 'FCFS',
  SJF: 'SJF (Non-preemptive)',
  PRIORITY: 'Priority (Non-preemptive)',
  RR: 'Round Robin',
};

function AlgorithmComparison({
  processesCount,
  timeQuantum,
  onChangeQuantum,
  comparisonResult,
  onRunComparison,
  busy,
}) {
  const [error, setError] = useState('');

  async function handleCompare(event) {
    event.preventDefault();
    setError('');

    if (processesCount === 0) {
      setError('Process list is empty. Add processes before comparing algorithms.');
      return;
    }

    const q = Number(timeQuantum);
    if (!Number.isInteger(q) || q <= 0) {
      setError('Time quantum must be a positive integer.');
      return;
    }

    try {
      await onRunComparison(q);
    } catch (err) {
      setError(err.message);
    }
  }

  const rows = comparisonResult?.results || [];
  const maxWaiting = Math.max(...rows.map((r) => r.averages.avgWaitingTime), 1);
  const maxTurnaround = Math.max(...rows.map((r) => r.averages.avgTurnaroundTime), 1);

  return (
    <div className="page-stack">
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Compare All 4 Scheduling Algorithms</h2>
            <p className="card-subtitle">
              Executes FCFS, SJF, Priority, and Round Robin in C on your {processesCount} current process(es)
            </p>
          </div>
        </div>

        <form className="scheduler-toolbar" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }} onSubmit={handleCompare}>
          <div className="form-field quantum-input">
            <label htmlFor="compare-quantum">RR Time Quantum (ms)</label>
            <input
              id="compare-quantum"
              type="number"
              min="1"
              max="100"
              value={timeQuantum}
              onChange={(e) => onChangeQuantum(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Comparing in C...' : 'Run Algorithm Comparison'}
          </button>
        </form>

        {error && (
          <div className="form-error" style={{ marginTop: '14px' }}>
            {error}
          </div>
        )}
      </section>

      {rows.length === 0 ? (
        <div className="card empty-state">
          Click <strong>Run Algorithm Comparison</strong> to compute and compare all four algorithms using the C
          backend.
        </div>
      ) : (
        <>
          <section className="grid-2">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Average Waiting Time</h2>
                  <p className="card-subtitle">Lower values indicate less queue delay</p>
                </div>
              </div>

              {rows.map((row) => {
                const val = row.averages.avgWaitingTime;
                const width = (val / maxWaiting) * 100;
                const label =
                  row.algorithm === 'RR'
                    ? `Round Robin (Q = ${comparisonResult.timeQuantum})`
                    : ALGO_LABELS[row.algorithm] || row.algorithm;

                return (
                  <div key={row.algorithm} className="bar-row">
                    <div className="bar-label-row">
                      <span>{label}</span>
                      <span className="mono">{val.toFixed(2)} ms</span>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${width}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Average Turnaround Time</h2>
                  <p className="card-subtitle">Total time from arrival to completion</p>
                </div>
              </div>

              {rows.map((row) => {
                const val = row.averages.avgTurnaroundTime;
                const width = (val / maxTurnaround) * 100;
                const label =
                  row.algorithm === 'RR'
                    ? `Round Robin (Q = ${comparisonResult.timeQuantum})`
                    : ALGO_LABELS[row.algorithm] || row.algorithm;

                return (
                  <div key={row.algorithm} className="bar-row">
                    <div className="bar-label-row">
                      <span>{label}</span>
                      <span className="mono">{val.toFixed(2)} ms</span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ width: `${width}%`, backgroundColor: 'var(--accent-teal)' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Side-by-Side Comparison Table</h2>
                <p className="card-subtitle">Live comparison generated by the C backend</p>
              </div>
              <span className="badge badge-terminated">C Engine Output</span>
            </div>

            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Algorithm</th>
                    <th>Avg Waiting Time</th>
                    <th>Avg Turnaround Time</th>
                    <th>Avg Response Time</th>
                    <th>Context Switches</th>
                    <th>CPU Utilization</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const label =
                      row.algorithm === 'RR'
                        ? `Round Robin (Q = ${comparisonResult.timeQuantum})`
                        : ALGO_LABELS[row.algorithm] || row.algorithm;

                    return (
                      <tr key={row.algorithm}>
                        <td>
                          <strong>{label}</strong>
                        </td>
                        <td className="mono">{row.averages.avgWaitingTime.toFixed(2)} ms</td>
                        <td className="mono">{row.averages.avgTurnaroundTime.toFixed(2)} ms</td>
                        <td className="mono">{row.averages.avgResponseTime.toFixed(2)} ms</td>
                        <td className="mono">{row.averages.contextSwitches}</td>
                        <td>
                          <span className="badge badge-safe">{row.averages.cpuUtilization.toFixed(1)}%</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default AlgorithmComparison;
