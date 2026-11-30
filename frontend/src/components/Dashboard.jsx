import React from 'react';
import SummaryCard from './SummaryCard';

function Dashboard({ processes, selectedAlgorithm, scheduleResult, bankerState, onNavigate }) {
  const totalBurst = processes.reduce((sum, proc) => sum + proc.burstTime, 0);

  const avgWaitDisplay = scheduleResult
    ? `${scheduleResult.averages.avgWaitingTime.toFixed(2)} ms`
    : 'Not run yet';

  const bankerStatus = bankerState
    ? bankerState.isSafe
      ? 'SAFE'
      : 'UNSAFE'
    : 'Loading...';

  const bankerHint = bankerState
    ? bankerState.isSafe
      ? `Sequence: ${bankerState.safeSequence.map((id) => `P${id}`).join(' → ')}`
      : 'No safe execution sequence found'
    : 'Checking resource matrices';

  return (
    <div className="page-stack">
      <section className="grid-4" aria-label="Simulator summary metrics">
        <SummaryCard
          label="Total Processes"
          value={processes.length}
          hint={`Combined burst: ${totalBurst} ms`}
          tone="blue"
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <rect x="8" y="2" width="8" height="4" rx="1" />
            </svg>
          }
        />

        <SummaryCard
          label="Selected Scheduler"
          value={selectedAlgorithm}
          hint={scheduleResult ? `Last run: ${scheduleResult.algorithm}` : 'Ready to simulate in C'}
          tone="purple"
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="4" y="4" width="16" height="16" rx="2" />
              <rect x="9" y="9" width="6" height="6" />
            </svg>
          }
        />

        <SummaryCard
          label="Last Avg Waiting Time"
          value={avgWaitDisplay}
          hint={scheduleResult ? `Avg TAT: ${scheduleResult.averages.avgTurnaroundTime.toFixed(2)} ms` : 'Run CPU Scheduling to compute'}
          tone="teal"
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
          }
        />

        <SummaryCard
          label="Banker’s System State"
          value={bankerStatus}
          hint={bankerHint}
          tone={bankerState && !bankerState.isSafe ? 'danger' : 'green'}
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          }
        />
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Simulator Modules</h2>
              <p className="card-subtitle">Executed via Express REST API and compiled C backend</p>
            </div>
          </div>

          <div className="module-list">
            <div className="module-item">
              <div>
                <div className="module-item-title">Process Management (Linked List)</div>
                <div className="module-item-desc">Add, update, and delete processes stored across requests</div>
              </div>
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate('processes')}>
                Open
              </button>
            </div>

            <div className="module-item">
              <div>
                <div className="module-item-title">CPU Scheduling &amp; Gantt Chart</div>
                <div className="module-item-desc">FCFS, Non-preemptive SJF, Priority, and Round Robin</div>
              </div>
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate('scheduling')}>
                Open
              </button>
            </div>

            <div className="module-item">
              <div>
                <div className="module-item-title">Algorithm Comparison</div>
                <div className="module-item-desc">Side-by-side waiting, turnaround, and response time analysis</div>
              </div>
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate('comparison')}>
                Open
              </button>
            </div>

            <div className="module-item">
              <div>
                <div className="module-item-title">Resource Management (Banker’s)</div>
                <div className="module-item-desc">Edit Allocation, Maximum, Available and detect safe sequences</div>
              </div>
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate('resources')}>
                Open
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Current Process Queue</h2>
              <p className="card-subtitle">Synchronized with backend state</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('processes')}>
              Manage
            </button>
          </div>

          {processes.length === 0 ? (
            <p className="muted-text">No processes currently registered. Add processes in Process Management.</p>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>PID</th>
                    <th>Arrival</th>
                    <th>Burst</th>
                    <th>Priority</th>
                    <th>State</th>
                  </tr>
                </thead>
                <tbody>
                  {processes.map((proc) => (
                    <tr key={proc.processID}>
                      <td>
                        <span className="pid-tag">P{proc.processID}</span>
                      </td>
                      <td className="mono">{proc.arrivalTime}</td>
                      <td className="mono">{proc.burstTime}</td>
                      <td className="mono">{proc.priority}</td>
                      <td>
                        <span className={`badge badge-${proc.state.toLowerCase()}`}>{proc.state}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
