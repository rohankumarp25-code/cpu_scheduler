const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Server returned invalid response (HTTP ${response.status}).`);
  }

  if (!response.ok || data?.ok === false) {
    throw new Error(data?.error || `Request failed with status ${response.status}`);
  }

  return data;
}

export const api = {
  health: () => request('/health'),

  getProcesses: () => request('/processes'),
  addProcess: (process) =>
    request('/processes', {
      method: 'POST',
      body: JSON.stringify(process),
    }),
  updateProcess: (processID, updates) =>
    request(`/processes/${processID}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  deleteProcess: (processID) =>
    request(`/processes/${processID}`, {
      method: 'DELETE',
    }),
  clearProcesses: () =>
    request('/processes/clear', { method: 'POST' }),
  resetProcesses: () =>
    request('/processes/reset', { method: 'POST' }),

  getLastSchedule: () => request('/schedule/last'),
  runSchedule: (algorithm, timeQuantum) =>
    request('/schedule', {
      method: 'POST',
      body: JSON.stringify({ algorithm, timeQuantum }),
    }),
  compareAlgorithms: (timeQuantum) =>
    request('/compare', {
      method: 'POST',
      body: JSON.stringify({ timeQuantum }),
    }),

  getResources: () => request('/resources'),
  checkBankers: (payload) =>
    request('/resources/check', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  requestBankersResource: (requestProcessID, reqVector) =>
    request('/resources/request', {
      method: 'POST',
      body: JSON.stringify({ requestProcessID, request: reqVector }),
    }),
  resetResources: () =>
    request('/resources/reset', { method: 'POST' }),
};
