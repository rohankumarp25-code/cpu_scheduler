import React, { useEffect, useState } from 'react';
import ResourceMatrixTable from './ResourceMatrixTable';

function resizeMatrix(matrix, rows, cols) {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => Number(matrix?.[r]?.[c] ?? 0))
  );
}

function ResourceManagement({
  bankerState,
  onCheckBankers,
  onRequestResource,
  onResetResources,
  busy,
}) {
  const [processCount, setProcessCount] = useState(5);
  const [resourceCount, setResourceCount] = useState(3);
  const [processIDs, setProcessIDs] = useState([0, 1, 2, 3, 4]);
  const [allocation, setAllocation] = useState([]);
  const [maximum, setMaximum] = useState([]);
  const [available, setAvailable] = useState([]);

  const [requestPid, setRequestPid] = useState(0);
  const [requestVec, setRequestVec] = useState([0, 0, 0]);
  const [requestFeedback, setRequestFeedback] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!bankerState) return;
    setProcessCount(bankerState.processCount);
    setResourceCount(bankerState.resourceCount);
    setProcessIDs(bankerState.processIDs);
    setAllocation(bankerState.allocation);
    setMaximum(bankerState.maximum);
    setAvailable(bankerState.available);
    setRequestPid(bankerState.processIDs[0] ?? 0);
    setRequestVec(Array.from({ length: bankerState.resourceCount }, () => 0));
  }, [bankerState]);

  function handleDimensionsChange(nextProcesses, nextResources) {
    const p = Math.max(1, Math.min(10, Number(nextProcesses) || 1));
    const r = Math.max(1, Math.min(6, Number(nextResources) || 1));
    setProcessCount(p);
    setResourceCount(r);
    setProcessIDs(Array.from({ length: p }, (_, i) => i));
    setAllocation((prev) => resizeMatrix(prev, p, r));
    setMaximum((prev) => resizeMatrix(prev, p, r));
    setAvailable((prev) => Array.from({ length: r }, (_, c) => Number(prev?.[c] ?? 0)));
    setRequestVec(Array.from({ length: r }, () => 0));
    setRequestPid(0);
    setRequestFeedback(null);
    setError('');
  }

  function updateMatrixCell(setter, rowIdx, colIdx, rawValue) {
    const val = rawValue === '' ? '' : Math.max(0, parseInt(rawValue, 10) || 0);
    setter((prev) =>
      prev.map((row, r) => (r === rowIdx ? row.map((cell, c) => (c === colIdx ? val : cell)) : row))
    );
  }

  function updateAvailableCell(colIdx, rawValue) {
    const val = rawValue === '' ? '' : Math.max(0, parseInt(rawValue, 10) || 0);
    setAvailable((prev) => prev.map((cell, c) => (c === colIdx ? val : cell)));
  }

  function normalizeMatrix(mat) {
    return mat.map((row) => row.map((v) => (v === '' ? 0 : Number(v))));
  }

  async function handleRunCheck(event) {
    event.preventDefault();
    setError('');
    setRequestFeedback(null);

    const cleanAlloc = normalizeMatrix(allocation);
    const cleanMax = normalizeMatrix(maximum);
    const cleanAvail = available.map((v) => (v === '' ? 0 : Number(v)));

    for (let i = 0; i < processCount; i++) {
      for (let j = 0; j < resourceCount; j++) {
        if (cleanAlloc[i][j] > cleanMax[i][j]) {
          setError(`Invalid input at P${processIDs[i]} R${j}: Allocation (${cleanAlloc[i][j]}) cannot exceed Maximum (${cleanMax[i][j]}).`);
          return;
        }
      }
    }

    try {
      await onCheckBankers({
        processCount,
        resourceCount,
        processIDs,
        allocation: cleanAlloc,
        maximum: cleanMax,
        available: cleanAvail,
      });
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleResourceRequest(event) {
    event.preventDefault();
    setError('');
    setRequestFeedback(null);

    try {
      const cleanReq = requestVec.map((v) => (v === '' ? 0 : Number(v)));
      const res = await onRequestResource(Number(requestPid), cleanReq);
      setRequestFeedback(
        res.requestStatus === 'GRANTED'
          ? { type: 'safe', text: `Request GRANTED for P${requestPid}. System remains in a SAFE state.` }
          : {
              type: 'unsafe',
              text: `Request DENIED for P${requestPid}. Granting it would exceed available resources or cause an UNSAFE state.`,
            }
      );
    } catch (err) {
      setError(err.message);
    }
  }

  if (!bankerState) {
    return <div className="card">Loading Banker’s Algorithm state from C backend...</div>;
  }

  return (
    <div className="page-stack">
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Banker’s Algorithm Configuration &amp; Safety Result</h2>
            <p className="card-subtitle">
              Edit dimensions, Available, Allocation, and Maximum matrices, then run <code>isSafeState()</code> in C
            </p>
          </div>
          <span className={`badge ${bankerState.isSafe ? 'badge-safe' : 'badge-unsafe'}`}>
            {bankerState.isSafe ? 'SAFE STATE' : 'UNSAFE STATE'}
          </span>
        </div>

        <form onSubmit={handleRunCheck}>
          <div className="banker-controls">
            <div className="form-field matrix-dim-input">
              <label htmlFor="banker-procs">Processes (1–10)</label>
              <input
                id="banker-procs"
                type="number"
                min="1"
                max="10"
                value={processCount}
                onChange={(e) => handleDimensionsChange(e.target.value, resourceCount)}
              />
            </div>

            <div className="form-field matrix-dim-input">
              <label htmlFor="banker-res">Resource Types (1–6)</label>
              <input
                id="banker-res"
                type="number"
                min="1"
                max="6"
                value={resourceCount}
                onChange={(e) => handleDimensionsChange(processCount, e.target.value)}
              />
            </div>

            <div className="btn-group" style={{ marginLeft: 'auto' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setError('');
                  setRequestFeedback(null);
                  onResetResources();
                }}
                disabled={busy}
              >
                Reset Default (5×3)
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Checking in C...' : 'Execute Banker’s Algorithm'}
              </button>
            </div>
          </div>

          <div style={{ marginTop: '18px' }}>
            <div className="summary-label" style={{ marginBottom: '8px' }}>
              Available Resources Vector
            </div>
            <div className="available-grid">
              {available.map((val, idx) => (
                <div key={idx} className="resource-chip">
                  <div className="resource-chip-name">Resource R{idx}</div>
                  <input
                    type="number"
                    min="0"
                    className="matrix-input matrix-input-lg"
                    aria-label={`Available Resource R${idx}`}
                    value={val}
                    onChange={(e) => updateAvailableCell(idx, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>
        </form>

        {error && (
          <div className="form-error" style={{ marginTop: '16px' }}>
            {error}
          </div>
        )}

        <div style={{ marginTop: '18px' }}>
          <div className="summary-label" style={{ marginBottom: '8px' }}>
            Safety Detection Result (from C <code>isSafeState()</code>)
          </div>
          {bankerState.isSafe ? (
            <div className="safe-sequence-box">
              {bankerState.safeSequence.map((pid, idx) => (
                <React.Fragment key={`${pid}-${idx}`}>
                  <span className="seq-step">P{pid}</span>
                  {idx < bankerState.safeSequence.length - 1 && <span aria-hidden="true">→</span>}
                </React.Fragment>
              ))}
            </div>
          ) : (
            <div className="unsafe-sequence-box">
              System is in an <strong>UNSAFE state</strong> — deadlock is possible; no safe execution sequence exists.
            </div>
          )}
        </div>
      </section>

      <section className="grid-2">
        <ResourceMatrixTable
          title="Allocation Matrix"
          subtitle="Edit resources currently allocated to each process"
          resourceCount={resourceCount}
          processIDs={processIDs}
          matrix={allocation}
          editable
          onChangeCell={(r, c, val) => updateMatrixCell(setAllocation, r, c, val)}
        />

        <ResourceMatrixTable
          title="Maximum Matrix"
          subtitle="Edit maximum resource demand declared by each process"
          resourceCount={resourceCount}
          processIDs={processIDs}
          matrix={maximum}
          editable
          onChangeCell={(r, c, val) => updateMatrixCell(setMaximum, r, c, val)}
        />
      </section>

      <section className="grid-2">
        <ResourceMatrixTable
          title="Need Matrix (Maximum − Allocation)"
          subtitle="Automatically calculated by calculateNeed() in C"
          resourceCount={bankerState.resourceCount}
          processIDs={bankerState.processIDs}
          matrix={bankerState.need}
          editable={false}
        />

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Resource Request Simulator</h2>
              <p className="card-subtitle">
                Tests dynamic requests using <code>requestResources()</code> in C
              </p>
            </div>
          </div>

          <form className="form-stack" onSubmit={handleResourceRequest}>
            <div className="form-field">
              <label htmlFor="req-pid">Requesting Process</label>
              <select
                id="req-pid"
                value={requestPid}
                onChange={(e) => setRequestPid(Number(e.target.value))}
              >
                {bankerState.processIDs.map((pid) => (
                  <option key={pid} value={pid}>
                    P{pid}
                  </option>
                ))}
              </select>
            </div>

            <div className="available-grid">
              {requestVec.map((val, idx) => (
                <div key={idx} className="resource-chip">
                  <div className="resource-chip-name">Req R{idx}</div>
                  <input
                    type="number"
                    min="0"
                    className="matrix-input"
                    aria-label={`Request Resource R${idx}`}
                    value={val}
                    onChange={(e) => {
                      const next = e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value, 10) || 0);
                      setRequestVec((prev) => prev.map((v, i) => (i === idx ? next : v)));
                    }}
                  />
                </div>
              ))}
            </div>

            {requestFeedback && (
              <div className={requestFeedback.type === 'safe' ? 'safe-sequence-box' : 'unsafe-sequence-box'}>
                {requestFeedback.text}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={busy}>
              Test Resource Request
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

export default ResourceManagement;
