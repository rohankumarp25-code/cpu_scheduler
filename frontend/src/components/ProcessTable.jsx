import React from 'react';

function ProcessTable({
  processes,
  editingId,
  onEditProcess,
  onRemoveProcess,
  onClearAll,
  onResetDefaults,
  busy,
}) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Process Table ({processes.length})</h2>
          <p className="card-subtitle">Managed by C linked-list operations via Express API</p>
        </div>
        <div className="btn-group">
          <button type="button" className="btn btn-secondary" onClick={onResetDefaults} disabled={busy}>
            Load Defaults
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClearAll} disabled={busy || processes.length === 0}>
            Clear All
          </button>
        </div>
      </div>

      {processes.length === 0 ? (
        <div className="empty-state">
          No processes in the queue. Add a process using the form or click <strong>Load Defaults</strong>.
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Process ID</th>
                <th>Arrival Time</th>
                <th>Burst Time</th>
                <th>Priority</th>
                <th>State</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {processes.map((proc) => (
                <tr key={proc.processID} className={editingId === proc.processID ? 'row-editing' : ''}>
                  <td>
                    <span className="pid-tag">P{proc.processID}</span>
                  </td>
                  <td className="mono">{proc.arrivalTime}</td>
                  <td className="mono">{proc.burstTime}</td>
                  <td className="mono">{proc.priority}</td>
                  <td>
                    <span className={`badge badge-${proc.state.toLowerCase()}`}>{proc.state}</span>
                  </td>
                  <td>
                    <div className="btn-group">
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => onEditProcess(proc)}
                        disabled={busy}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-ghost"
                        onClick={() => onRemoveProcess(proc.processID)}
                        disabled={busy}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ProcessTable;
