import React, { useState } from 'react';
import { ALGORITHMS } from '../constants/algorithms';
import GanttChart from './GanttChart';
import SchedulingMetrics from './SchedulingMetrics';

function CpuScheduling({
  processesCount,
  selectedAlgorithm,
  onSelectAlgorithm,
  timeQuantum,
  onChangeQuantum,
  scheduleResult,
  onRunSchedule,
  busy,
}) {
  const [error, setError] = useState('');
  const isRoundRobinSelected = selectedAlgorithm === 'RR';

  async function handleRunSimulation(event) {
    event.preventDefault();
    setError('');

    if (processesCount === 0) {
      setError('Process list is empty. Add at least one process in Process Management first.');
      return;
    }

    const q = Number(timeQuantum);
    if (isRoundRobinSelected && (!Number.isInteger(q) || q <= 0)) {
      setError('Time quantum must be a positive integer.');
      return;
    }

    try {
      await onRunSchedule(selectedAlgorithm, q);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Select Scheduling Algorithm</h2>
            <p className="card-subtitle">
              Runs the selected algorithm in your C backend against {processesCount} stored process(es)
            </p>
          </div>
        </div>

        <form onSubmit={handleRunSimulation}>
          <div className="algo-grid" role="radiogroup" aria-label="CPU Scheduling Algorithms">
            {ALGORITHMS.map((algo) => {
              const isSelected = selectedAlgorithm === algo.id;
              return (
                <button
                  key={algo.id}
                  type="button"
                  className={`algo-option ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    onSelectAlgorithm(algo.id);
                    setError('');
                  }}
                  aria-pressed={isSelected}
                >
                  <div className="algo-option-title">{algo.name}</div>
                  <div className="algo-option-sub">{algo.description}</div>
                </button>
              );
            })}
          </div>

          <div className="scheduler-toolbar">
            <div className="quantum-group">
              {isRoundRobinSelected ? (
                <div className="form-field quantum-input">
                  <label htmlFor="time-quantum">Time Quantum (ms)</label>
                  <input
                    id="time-quantum"
                    type="number"
                    min="1"
                    max="100"
                    value={timeQuantum}
                    onChange={(e) => onChangeQuantum(e.target.value)}
                  />
                </div>
              ) : (
                <p className="muted-text">
                  Time Quantum is only required when <strong>Round Robin</strong> is selected.
                </p>
              )}
            </div>

            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Running C Engine...' : 'Run Scheduling'}
            </button>
          </div>

          {error && (
            <div className="form-error" style={{ marginTop: '14px' }}>
              {error}
            </div>
          )}
        </form>
      </section>

      {scheduleResult ? (
        <>
          <GanttChart result={scheduleResult} />
          <SchedulingMetrics result={scheduleResult} />
        </>
      ) : (
        <div className="card empty-state">
          Choose an algorithm above and click <strong>Run Scheduling</strong> to execute your C scheduler and view
          the Gantt chart and metrics.
        </div>
      )}
    </div>
  );
}

export default CpuScheduling;
