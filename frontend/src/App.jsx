import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import ProcessManagement from './components/ProcessManagement';
import CpuScheduling from './components/CpuScheduling';
import AlgorithmComparison from './components/AlgorithmComparison';
import ResourceManagement from './components/ResourceManagement';

function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [backendOnline, setBackendOnline] = useState(true);
  const [globalError, setGlobalError] = useState('');
  const [busy, setBusy] = useState(false);

  const [processes, setProcesses] = useState([]);
  const [selectedAlgorithm, setSelectedAlgorithm] = useState('FCFS');
  const [timeQuantum, setTimeQuantum] = useState(2);
  const [scheduleResult, setScheduleResult] = useState(null);
  const [comparisonResult, setComparisonResult] = useState(null);
  const [bankerState, setBankerState] = useState(null);

  const loadInitialData = useCallback(async () => {
    try {
      setGlobalError('');
      const [procRes, lastRes, resRes] = await Promise.all([
        api.getProcesses(),
        api.getLastSchedule(),
        api.getResources(),
      ]);
      setProcesses(procRes.processes || []);
      setScheduleResult(lastRes.schedule || null);
      setComparisonResult(lastRes.comparison || null);
      setBankerState(resRes);
      setBackendOnline(true);
    } catch (err) {
      setBackendOnline(false);
      setGlobalError(`Unable to connect to Express backend: ${err.message}`);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  async function handleAddProcess(newProcess) {
    setBusy(true);
    try {
      const res = await api.addProcess(newProcess);
      setProcesses(res.processes);
      setScheduleResult(null);
      setComparisonResult(null);
      setBackendOnline(true);
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateProcess(processID, updates) {
    setBusy(true);
    try {
      const res = await api.updateProcess(processID, updates);
      setProcesses(res.processes);
      setScheduleResult(null);
      setComparisonResult(null);
      setBackendOnline(true);
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveProcess(processID) {
    setBusy(true);
    try {
      const res = await api.deleteProcess(processID);
      setProcesses(res.processes);
      setScheduleResult(null);
      setComparisonResult(null);
      setBackendOnline(true);
    } catch (err) {
      setGlobalError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleClearProcesses() {
    setBusy(true);
    try {
      const res = await api.clearProcesses();
      setProcesses(res.processes);
      setScheduleResult(null);
      setComparisonResult(null);
    } catch (err) {
      setGlobalError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleResetProcesses() {
    setBusy(true);
    try {
      const res = await api.resetProcesses();
      setProcesses(res.processes);
      setScheduleResult(null);
      setComparisonResult(null);
    } catch (err) {
      setGlobalError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRunSchedule(algorithm, quantum) {
    setBusy(true);
    try {
      const res = await api.runSchedule(algorithm, quantum);
      setScheduleResult(res);
      setBackendOnline(true);
      return res;
    } finally {
      setBusy(false);
    }
  }

  async function handleRunComparison(quantum) {
    setBusy(true);
    try {
      const res = await api.compareAlgorithms(quantum);
      setComparisonResult(res);
      setBackendOnline(true);
      return res;
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckBankers(payload) {
    setBusy(true);
    try {
      const res = await api.checkBankers(payload);
      setBankerState(res);
      setBackendOnline(true);
      return res;
    } finally {
      setBusy(false);
    }
  }

  async function handleRequestResource(requestProcessID, reqVec) {
    setBusy(true);
    try {
      const res = await api.requestBankersResource(requestProcessID, reqVec);
      setBankerState(res);
      setBackendOnline(true);
      return res;
    } finally {
      setBusy(false);
    }
  }

  async function handleResetResources() {
    setBusy(true);
    try {
      const res = await api.resetResources();
      setBankerState(res);
      setBackendOnline(true);
    } catch (err) {
      setGlobalError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function renderActivePage() {
    switch (activePage) {
      case 'dashboard':
        return (
          <Dashboard
            processes={processes}
            selectedAlgorithm={selectedAlgorithm}
            scheduleResult={scheduleResult}
            bankerState={bankerState}
            onNavigate={setActivePage}
          />
        );
      case 'processes':
        return (
          <ProcessManagement
            processes={processes}
            onAddProcess={handleAddProcess}
            onUpdateProcess={handleUpdateProcess}
            onRemoveProcess={handleRemoveProcess}
            onClearAll={handleClearProcesses}
            onResetDefaults={handleResetProcesses}
            busy={busy}
            error={globalError}
          />
        );
      case 'scheduling':
        return (
          <CpuScheduling
            processesCount={processes.length}
            selectedAlgorithm={selectedAlgorithm}
            onSelectAlgorithm={setSelectedAlgorithm}
            timeQuantum={timeQuantum}
            onChangeQuantum={setTimeQuantum}
            scheduleResult={scheduleResult}
            onRunSchedule={handleRunSchedule}
            busy={busy}
          />
        );
      case 'comparison':
        return (
          <AlgorithmComparison
            processesCount={processes.length}
            timeQuantum={timeQuantum}
            onChangeQuantum={setTimeQuantum}
            comparisonResult={comparisonResult}
            onRunComparison={handleRunComparison}
            busy={busy}
          />
        );
      case 'resources':
        return (
          <ResourceManagement
            bankerState={bankerState}
            onCheckBankers={handleCheckBankers}
            onRequestResource={handleRequestResource}
            onResetResources={handleResetResources}
            busy={busy}
          />
        );
      default:
        return null;
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="main-wrapper">
        <Header
          activePage={activePage}
          backendOnline={backendOnline}
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        />
        <main className="page-content">
          {globalError && activePage !== 'processes' && (
            <div className="form-error" style={{ marginBottom: '18px' }}>
              {globalError}
            </div>
          )}
          {renderActivePage()}
        </main>
      </div>
    </div>
  );
}

export default App;
