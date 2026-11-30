import React from 'react';

function Header({ activePage, backendOnline, onToggleSidebar }) {
  const PAGE_META = {
    dashboard: {
      title: 'Dashboard Overview',
      subtitle: 'Live process queue, C scheduler results, and Banker’s state',
    },
    processes: {
      title: 'Process Management',
      subtitle: 'Create, edit, and remove processes backed by C linked lists',
    },
    scheduling: {
      title: 'CPU Scheduling',
      subtitle: 'Run FCFS, SJF, Priority, or Round Robin via the C execution engine',
    },
    comparison: {
      title: 'Algorithm Comparison',
      subtitle: 'Compare live waiting, turnaround, and response metrics from C',
    },
    resources: {
      title: 'Resource Management (Banker’s Algorithm)',
      subtitle: 'Edit Allocation, Maximum, and Available matrices and check safe states in C',
    },
  };

  const meta = PAGE_META[activePage] || PAGE_META.dashboard;

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 6h18M3 12h18M3 18h18" />
          </svg>
        </button>

        <div>
          <h1 className="header-title">{meta.title}</h1>
          <p className="header-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div
        className={`header-badge ${backendOnline ? '' : 'offline'}`}
        title={backendOnline ? 'Express + C backend online' : 'Cannot reach Express backend'}
      >
        <span className="status-dot" />
        <span>{backendOnline ? 'C Backend Connected' : 'Backend Offline'}</span>
      </div>
    </header>
  );
}

export default Header;
