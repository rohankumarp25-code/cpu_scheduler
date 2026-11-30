import express from 'express';
import { CRunnerError, runCAction } from '../services/cRunner.js';
import { readState, withStateLock } from '../services/stateStore.js';

const router = express.Router();
const ALLOWED_ALGORITHMS = new Set(['FCFS', 'SJF', 'PRIORITY', 'RR']);

router.get('/schedule/last', async (_req, res, next) => {
  try {
    const state = await readState();
    res.json({
      ok: true,
      schedule: state.lastSchedule,
      comparison: state.lastComparison,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/schedule', async (req, res, next) => {
  try {
    const algorithm = String(req.body?.algorithm || '').toUpperCase();
    if (!ALLOWED_ALGORITHMS.has(algorithm)) {
      throw new CRunnerError('Invalid algorithm. Choose FCFS, SJF, PRIORITY, or RR.', 400);
    }

    let timeQuantum = 2;
    if (algorithm === 'RR') {
      const q = Number(req.body?.timeQuantum);
      if (!Number.isInteger(q) || q <= 0) {
        throw new CRunnerError('Time quantum must be a positive integer for Round Robin.', 400);
      }
      timeQuantum = q;
    }

    const result = await withStateLock(async (state) => {
      const cRes = await runCAction({
        action: 'schedule',
        algorithm,
        timeQuantum,
        processes: state.processes,
      });
      state.lastSchedule = cRes;
      return cRes;
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/compare', async (req, res, next) => {
  try {
    const rawQuantum = req.body?.timeQuantum ?? 2;
    const timeQuantum = Number(rawQuantum);
    if (!Number.isInteger(timeQuantum) || timeQuantum <= 0) {
      throw new CRunnerError('Time quantum must be a positive integer.', 400);
    }

    const result = await withStateLock(async (state) => {
      const cRes = await runCAction({
        action: 'compare',
        timeQuantum,
        processes: state.processes,
      });
      state.lastComparison = cRes;
      return cRes;
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
