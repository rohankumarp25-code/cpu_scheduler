import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_PATH = path.resolve(__dirname, '../src/server.js');
const TEST_PORT = 5099;
const BASE_URL = `http://localhost:${TEST_PORT}/api`;

let serverProc;

async function apiFetch(route, options = {}) {
  const res = await fetch(`${BASE_URL}${route}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function waitForServer(timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/health`);
      if (res.ok) return;
    } catch {
      // Wait and retry
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Express server did not become ready in time.');
}

before(async () => {
  serverProc = spawn(process.execPath, [SERVER_PATH], {
    env: { ...process.env, PORT: String(TEST_PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await waitForServer();
  await apiFetch('/processes/reset', { method: 'POST' });
  await apiFetch('/resources/reset', { method: 'POST' });
});

after(async () => {
  try {
    await apiFetch('/processes/reset', { method: 'POST' });
    await apiFetch('/resources/reset', { method: 'POST' });
  } catch {
    // Ignore cleanup errors
  }
  if (serverProc && !serverProc.killed) {
    serverProc.kill('SIGTERM');
  }
});

test('Health check succeeds', async () => {
  const { status, data } = await apiFetch('/health');
  assert.equal(status, 200);
  assert.equal(data.ok, true);
});

test('Process CRUD: add, update, delete, and invalid input handling', async () => {
  // Clear first
  let res = await apiFetch('/processes/clear', { method: 'POST' });
  assert.equal(res.status, 200);
  assert.equal(res.data.processes.length, 0);

  // Empty scheduling should fail gracefully with 400
  res = await apiFetch('/schedule', {
    method: 'POST',
    body: JSON.stringify({ algorithm: 'FCFS' }),
  });
  assert.equal(res.status, 400);
  assert.equal(res.data.ok, false);

  // Add process P10
  res = await apiFetch('/processes', {
    method: 'POST',
    body: JSON.stringify({ processID: 10, arrivalTime: 0, burstTime: 6, priority: 2 }),
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.processes.length, 1);
  assert.equal(res.data.processes[0].processID, 10);

  // Duplicate PID rejected
  res = await apiFetch('/processes', {
    method: 'POST',
    body: JSON.stringify({ processID: 10, arrivalTime: 1, burstTime: 3, priority: 1 }),
  });
  assert.equal(res.status, 400);
  assert.equal(res.data.ok, false);

  // Invalid burstTime rejected
  res = await apiFetch('/processes', {
    method: 'POST',
    body: JSON.stringify({ processID: 11, arrivalTime: 0, burstTime: 0, priority: 1 }),
  });
  assert.equal(res.status, 400);
  assert.equal(res.data.ok, false);

  // Update P10
  res = await apiFetch('/processes/10', {
    method: 'PUT',
    body: JSON.stringify({ arrivalTime: 1, burstTime: 4, priority: 1 }),
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.processes[0].burstTime, 4);
  assert.equal(res.data.processes[0].arrivalTime, 1);

  // Delete P10
  res = await apiFetch('/processes/10', { method: 'DELETE' });
  assert.equal(res.status, 200);
  assert.equal(res.data.processes.length, 0);
});

test('All 4 scheduling algorithms match independent calculations across multiple requests', async () => {
  await apiFetch('/processes/reset', { method: 'POST' });
  // Default processes:
  // P1(arr=0, burst=5, prio=2), P2(arr=1, burst=3, prio=1), P3(arr=2, burst=8, prio=4), P4(arr=3, burst=6, prio=3)

  // 1. FCFS
  const fcfs = await apiFetch('/schedule', {
    method: 'POST',
    body: JSON.stringify({ algorithm: 'FCFS' }),
  });
  assert.equal(fcfs.status, 200);
  assert.deepEqual(
    fcfs.data.gantt.map((g) => [g.processID, g.startTime, g.endTime]),
    [
      [1, 0, 5],
      [2, 5, 8],
      [3, 8, 16],
      [4, 16, 22],
    ]
  );
  assert.equal(fcfs.data.averages.avgWaitingTime, 5.75);
  assert.equal(fcfs.data.averages.avgTurnaroundTime, 11.25);
  assert.equal(fcfs.data.averages.avgResponseTime, 5.75);

  // 2. Non-preemptive SJF
  const sjf = await apiFetch('/schedule', {
    method: 'POST',
    body: JSON.stringify({ algorithm: 'SJF' }),
  });
  assert.equal(sjf.status, 200);
  assert.deepEqual(
    sjf.data.gantt.map((g) => [g.processID, g.startTime, g.endTime]),
    [
      [1, 0, 5],
      [2, 5, 8],
      [4, 8, 14],
      [3, 14, 22],
    ]
  );
  assert.equal(sjf.data.averages.avgWaitingTime, 5.25);
  assert.equal(sjf.data.averages.avgTurnaroundTime, 10.75);

  // 3. Non-preemptive Priority
  const prio = await apiFetch('/schedule', {
    method: 'POST',
    body: JSON.stringify({ algorithm: 'PRIORITY' }),
  });
  assert.equal(prio.status, 200);
  assert.deepEqual(
    prio.data.gantt.map((g) => [g.processID, g.startTime, g.endTime]),
    [
      [1, 0, 5],
      [2, 5, 8],
      [4, 8, 14],
      [3, 14, 22],
    ]
  );
  assert.equal(prio.data.averages.avgWaitingTime, 5.25);

  // 4. Round Robin with Quantum = 2 and Quantum = 3
  const rr2 = await apiFetch('/schedule', {
    method: 'POST',
    body: JSON.stringify({ algorithm: 'RR', timeQuantum: 2 }),
  });
  assert.equal(rr2.status, 200);
  assert.equal(rr2.data.timeQuantum, 2);
  assert.equal(rr2.data.averages.totalDuration, 22);
  assert.equal(rr2.data.averages.avgWaitingTime, 9.75);

  const rr3 = await apiFetch('/schedule', {
    method: 'POST',
    body: JSON.stringify({ algorithm: 'RR', timeQuantum: 3 }),
  });
  assert.equal(rr3.status, 200);
  assert.equal(rr3.data.timeQuantum, 3);
  assert.equal(rr3.data.averages.totalDuration, 22);
  assert.notEqual(rr3.data.gantt.length, rr2.data.gantt.length);

  // Invalid RR quantum rejected
  const badRR = await apiFetch('/schedule', {
    method: 'POST',
    body: JSON.stringify({ algorithm: 'RR', timeQuantum: 0 }),
  });
  assert.equal(badRR.status, 400);

  // Compare all 4 algorithms
  const cmp = await apiFetch('/compare', {
    method: 'POST',
    body: JSON.stringify({ timeQuantum: 2 }),
  });
  assert.equal(cmp.status, 200);
  assert.equal(cmp.data.results.length, 4);
  assert.deepEqual(
    cmp.data.results.map((r) => r.algorithm),
    ['FCFS', 'SJF', 'PRIORITY', 'RR']
  );
});

test('CPU Idle gap handling in C scheduler', async () => {
  await apiFetch('/processes/clear', { method: 'POST' });
  await apiFetch('/processes', {
    method: 'POST',
    body: JSON.stringify({ processID: 1, arrivalTime: 3, burstTime: 4, priority: 1 }),
  });
  const res = await apiFetch('/schedule', {
    method: 'POST',
    body: JSON.stringify({ algorithm: 'FCFS' }),
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.gantt[0].isIdle, true);
  assert.equal(res.data.gantt[0].startTime, 0);
  assert.equal(res.data.gantt[0].endTime, 3);
  assert.equal(res.data.gantt[1].processID, 1);
  assert.equal(res.data.gantt[1].startTime, 3);
  assert.equal(res.data.gantt[1].endTime, 7);
});

test('Banker Algorithm safe state, unsafe state, invalid input, and resource requests', async () => {
  // Default 5x3 is safe: [1, 3, 4, 0, 2]
  const safeRes = await apiFetch('/resources');
  assert.equal(safeRes.status, 200);
  assert.equal(safeRes.data.isSafe, true);
  assert.deepEqual(safeRes.data.safeSequence, [1, 3, 4, 0, 2]);
  assert.deepEqual(safeRes.data.need[0], [7, 4, 3]);

  // Request from P1 for [1, 0, 2] should be granted
  const reqGrant = await apiFetch('/resources/request', {
    method: 'POST',
    body: JSON.stringify({ requestProcessID: 1, request: [1, 0, 2] }),
  });
  assert.equal(reqGrant.status, 200);
  assert.equal(reqGrant.data.requestStatus, 'GRANTED');
  assert.equal(reqGrant.data.isSafe, true);

  // Check unsafe state (Available = [0, 0, 0])
  const unsafeRes = await apiFetch('/resources/check', {
    method: 'POST',
    body: JSON.stringify({
      processCount: 2,
      resourceCount: 2,
      processIDs: [0, 1],
      allocation: [
        [1, 0],
        [0, 1],
      ],
      maximum: [
        [2, 2],
        [2, 2],
      ],
      available: [0, 0],
    }),
  });
  assert.equal(unsafeRes.status, 200);
  assert.equal(unsafeRes.data.isSafe, false);
  assert.deepEqual(unsafeRes.data.safeSequence, []);

  // Invalid matrix where Allocation > Maximum should fail with 400
  const invalidRes = await apiFetch('/resources/check', {
    method: 'POST',
    body: JSON.stringify({
      processCount: 1,
      resourceCount: 2,
      processIDs: [0],
      allocation: [[5, 0]],
      maximum: [[2, 2]],
      available: [1, 1],
    }),
  });
  assert.equal(invalidRes.status, 400);
  assert.equal(invalidRes.data.ok, false);
});
