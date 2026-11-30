import express from 'express';
import { CRunnerError, runCAction } from '../services/cRunner.js';
import { createDefaultState, readState, withStateLock } from '../services/stateStore.js';

const router = express.Router();

function parseStrictInt(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    throw new CRunnerError(`${fieldName} is required.`, 400);
  }
  const num = Number(value);
  if (!Number.isInteger(num)) {
    throw new CRunnerError(`${fieldName} must be an integer.`, 400);
  }
  return num;
}

router.get('/', async (_req, res, next) => {
  try {
    const state = await readState();
    res.json({ ok: true, processes: state.processes });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const processID = parseStrictInt(req.body?.processID, 'processID');
    const arrivalTime = parseStrictInt(req.body?.arrivalTime, 'arrivalTime');
    const burstTime = parseStrictInt(req.body?.burstTime, 'burstTime');
    const priority = parseStrictInt(req.body?.priority, 'priority');

    const result = await withStateLock(async (state) => {
      const cRes = await runCAction({
        action: 'process_add',
        processes: state.processes,
        process: { processID, arrivalTime, burstTime, priority },
      });
      state.processes = cRes.processes;
      state.lastSchedule = null;
      state.lastComparison = null;
      return cRes;
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const processID = parseStrictInt(req.params.id, 'processID');
    const arrivalTime = parseStrictInt(req.body?.arrivalTime, 'arrivalTime');
    const burstTime = parseStrictInt(req.body?.burstTime, 'burstTime');
    const priority = parseStrictInt(req.body?.priority, 'priority');

    const result = await withStateLock(async (state) => {
      const cRes = await runCAction({
        action: 'process_update',
        processes: state.processes,
        process: { processID, arrivalTime, burstTime, priority },
      });
      state.processes = cRes.processes;
      state.lastSchedule = null;
      state.lastComparison = null;
      return cRes;
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const processID = parseStrictInt(req.params.id, 'processID');

    const result = await withStateLock(async (state) => {
      const cRes = await runCAction({
        action: 'process_delete',
        processes: state.processes,
        processID,
      });
      state.processes = cRes.processes;
      state.lastSchedule = null;
      state.lastComparison = null;
      return cRes;
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/clear', async (_req, res, next) => {
  try {
    const processes = await withStateLock(async (state) => {
      state.processes = [];
      state.lastSchedule = null;
      state.lastComparison = null;
      return state.processes;
    });
    res.json({ ok: true, processes });
  } catch (err) {
    next(err);
  }
});

router.post('/reset', async (_req, res, next) => {
  try {
    const processes = await withStateLock(async (state) => {
      state.processes = createDefaultState().processes;
      state.lastSchedule = null;
      state.lastComparison = null;
      return state.processes;
    });
    res.json({ ok: true, processes });
  } catch (err) {
    next(err);
  }
});

export default router;
