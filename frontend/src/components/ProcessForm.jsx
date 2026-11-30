import React, { useEffect, useState } from 'react';

function ProcessForm({ existingIds, editingProcess, onAddProcess, onUpdateProcess, onCancelEdit, busy }) {
  const [processID, setProcessID] = useState('');
  const [arrivalTime, setArrivalTime] = useState('0');
  const [burstTime, setBurstTime] = useState('');
  const [priority, setPriority] = useState('1');
  const [error, setError] = useState('');

  const isEditing = Boolean(editingProcess);

  useEffect(() => {
    if (editingProcess) {
      setProcessID(String(editingProcess.processID));
      setArrivalTime(String(editingProcess.arrivalTime));
      setBurstTime(String(editingProcess.burstTime));
      setPriority(String(editingProcess.priority));
      setError('');
    } else {
      setProcessID('');
      setArrivalTime('0');
      setBurstTime('');
      setPriority('1');
      setError('');
    }
  }, [editingProcess]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const parsedID = Number(processID);
    const parsedArrival = Number(arrivalTime);
    const parsedBurst = Number(burstTime);
    const parsedPriority = Number(priority);

    if (!Number.isInteger(parsedID) || parsedID <= 0) {
      setError('Process ID must be a positive integer.');
      return;
    }

    if (!isEditing && existingIds.includes(parsedID)) {
      setError(`Process P${parsedID} already exists. Use a unique ID.`);
      return;
    }

    if (arrivalTime === '' || !Number.isInteger(parsedArrival) || parsedArrival < 0) {
      setError('Arrival time must be an integer >= 0.');
      return;
    }

    if (burstTime === '' || !Number.isInteger(parsedBurst) || parsedBurst <= 0) {
      setError('Burst time must be an integer > 0.');
      return;
    }

    if (priority === '' || !Number.isInteger(parsedPriority) || parsedPriority < 0) {
      setError('Priority must be an integer >= 0.');
      return;
    }

    try {
      if (isEditing) {
        await onUpdateProcess(parsedID, {
          arrivalTime: parsedArrival,
          burstTime: parsedBurst,
          priority: parsedPriority,
        });
      } else {
        await onAddProcess({
          processID: parsedID,
          arrivalTime: parsedArrival,
          burstTime: parsedBurst,
          priority: parsedPriority,
        });
        setProcessID('');
        setArrivalTime('0');
        setBurstTime('');
        setPriority('1');
      }
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">{isEditing ? `Edit Process P${editingProcess.processID}` : 'Add New Process'}</h2>
          <p className="card-subtitle">
            {isEditing
              ? 'Updates arrival, burst, and priority in the C ProcessList'
              : 'Adds a process node to the C linked list'}
          </p>
        </div>
      </div>

      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="form-row-2">
          <div className="form-field">
            <label htmlFor="process-id">Process ID</label>
            <input
              id="process-id"
              type="number"
              min="1"
              placeholder="e.g. 5"
              value={processID}
              disabled={isEditing || busy}
              onChange={(e) => setProcessID(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="arrival-time">Arrival Time</label>
            <input
              id="arrival-time"
              type="number"
              min="0"
              disabled={busy}
              value={arrivalTime}
              onChange={(e) => setArrivalTime(e.target.value)}
            />
          </div>
        </div>

        <div className="form-row-2">
          <div className="form-field">
            <label htmlFor="burst-time">Burst Time</label>
            <input
              id="burst-time"
              type="number"
              min="1"
              placeholder="e.g. 4"
              disabled={busy}
              value={burstTime}
              onChange={(e) => setBurstTime(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="priority">Priority (lower = higher)</label>
            <input
              id="priority"
              type="number"
              min="0"
              disabled={busy}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            />
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="btn-group">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving...' : isEditing ? 'Save Changes' : '+ Add Process'}
          </button>
          {isEditing && (
            <button type="button" className="btn btn-secondary" onClick={onCancelEdit} disabled={busy}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export default ProcessForm;
