import React, { useState } from 'react';
import ProcessForm from './ProcessForm';
import ProcessTable from './ProcessTable';

function ProcessManagement({
  processes,
  onAddProcess,
  onUpdateProcess,
  onRemoveProcess,
  onClearAll,
  onResetDefaults,
  busy,
  error,
}) {
  const [editingProcess, setEditingProcess] = useState(null);
  const existingIds = processes.map((proc) => proc.processID);

  async function handleUpdate(id, updates) {
    await onUpdateProcess(id, updates);
    setEditingProcess(null);
  }

  async function handleRemove(id) {
    if (editingProcess?.processID === id) {
      setEditingProcess(null);
    }
    await onRemoveProcess(id);
  }

  return (
    <div className="page-stack">
      {error && <div className="form-error">{error}</div>}
      <div className="grid-asymmetric">
        <ProcessForm
          existingIds={existingIds}
          editingProcess={editingProcess}
          onAddProcess={onAddProcess}
          onUpdateProcess={handleUpdate}
          onCancelEdit={() => setEditingProcess(null)}
          busy={busy}
        />
        <ProcessTable
          processes={processes}
          editingId={editingProcess?.processID}
          onEditProcess={setEditingProcess}
          onRemoveProcess={handleRemove}
          onClearAll={() => {
            setEditingProcess(null);
            onClearAll();
          }}
          onResetDefaults={() => {
            setEditingProcess(null);
            onResetDefaults();
          }}
          busy={busy}
        />
      </div>
    </div>
  );
}

export default ProcessManagement;
