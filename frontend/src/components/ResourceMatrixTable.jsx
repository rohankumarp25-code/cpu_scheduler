import React from 'react';

function ResourceMatrixTable({
  title,
  subtitle,
  resourceCount,
  processIDs,
  matrix,
  editable = false,
  onChangeCell,
}) {
  const resourceIndices = Array.from({ length: resourceCount }, (_, idx) => idx);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">{title}</h2>
          <p className="card-subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Process</th>
              {resourceIndices.map((idx) => (
                <th key={idx}>R{idx}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, rowIdx) => (
              <tr key={processIDs[rowIdx] ?? rowIdx}>
                <td>
                  <span className="pid-tag">P{processIDs[rowIdx] ?? rowIdx}</span>
                </td>
                {row.map((val, colIdx) => (
                  <td key={colIdx} className="mono">
                    {editable ? (
                      <input
                        type="number"
                        min="0"
                        className="matrix-input"
                        aria-label={`${title} P${processIDs[rowIdx] ?? rowIdx} R${colIdx}`}
                        value={val}
                        onChange={(e) => onChangeCell(rowIdx, colIdx, e.target.value)}
                      />
                    ) : (
                      val
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ResourceMatrixTable;
