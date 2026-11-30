import express from 'express';
import { CRunnerError, runCAction } from '../services/cRunner.js';
import { createDefaultState, readState, withStateLock } from '../services/stateStore.js';

const router = express.Router();

function validateResourcePayload(body) {
  const processCount = Number(body?.processCount);
  const resourceCount = Number(body?.resourceCount);

  if (!Number.isInteger(processCount) || processCount < 1 || processCount > 100) {
    throw new CRunnerError('processCount must be an integer between 1 and 100.', 400);
  }
  if (!Number.isInteger(resourceCount) || resourceCount < 1 || resourceCount > 10) {
    throw new CRunnerError('resourceCount must be an integer between 1 and 10.', 400);
  }

  const { allocation, maximum, available } = body || {};
  if (!Array.isArray(allocation) || allocation.length !== processCount) {
    throw new CRunnerError(`allocation must have ${processCount} rows.`, 400);
  }
  if (!Array.isArray(maximum) || maximum.length !== processCount) {
    throw new CRunnerError(`maximum must have ${processCount} rows.`, 400);
  }
  if (!Array.isArray(available) || available.length !== resourceCount) {
    throw new CRunnerError(`available must have ${resourceCount} entries.`, 400);
  }

  const cleanAlloc = allocation.map((row, i) => {
    if (!Array.isArray(row) || row.length !== resourceCount) {
      throw new CRunnerError(`allocation row ${i} must have ${resourceCount} entries.`, 400);
    }
    return row.map((v) => {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0) {
        throw new CRunnerError('All allocation entries must be non-negative integers.', 400);
      }
      return n;
    });
  });

  const cleanMax = maximum.map((row, i) => {
    if (!Array.isArray(row) || row.length !== resourceCount) {
      throw new CRunnerError(`maximum row ${i} must have ${resourceCount} entries.`, 400);
    }
    return row.map((v) => {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0) {
        throw new CRunnerError('All maximum entries must be non-negative integers.', 400);
      }
      return n;
    });
  });

  const cleanAvail = available.map((v) => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0) {
      throw new CRunnerError('All available entries must be non-negative integers.', 400);
    }
    return n;
  });

  const processIDs = Array.isArray(body?.processIDs) && body.processIDs.length === processCount
    ? body.processIDs.map((v, idx) => (Number.isInteger(Number(v)) ? Number(v) : idx))
    : Array.from({ length: processCount }, (_, idx) => idx);

  return {
    processCount,
    resourceCount,
    processIDs,
    allocation: cleanAlloc,
    maximum: cleanMax,
    available: cleanAvail,
  };
}

router.get('/', async (_req, res, next) => {
  try {
    const state = await readState();
    const cRes = await runCAction({
      action: 'bankers_check',
      ...state.resources,
    });
    res.json(cRes);
  } catch (err) {
    next(err);
  }
});

router.post('/check', async (req, res, next) => {
  try {
    const clean = validateResourcePayload(req.body);
    const result = await withStateLock(async (state) => {
      const cRes = await runCAction({
        action: 'bankers_check',
        ...clean,
      });
      state.resources = clean;
      return cRes;
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/request', async (req, res, next) => {
  try {
    const requestProcessID = Number(req.body?.requestProcessID);
    if (!Number.isInteger(requestProcessID)) {
      throw new CRunnerError('requestProcessID must be an integer.', 400);
    }
    if (!Array.isArray(req.body?.request)) {
      throw new CRunnerError('request must be an array of integers.', 400);
    }

    const result = await withStateLock(async (state) => {
      const cleanReq = req.body.request.map((v) => {
        const n = Number(v);
        if (!Number.isInteger(n) || n < 0) {
          throw new CRunnerError('Request values must be non-negative integers.', 400);
        }
        return n;
      });

      const cRes = await runCAction({
        action: 'bankers_request',
        ...state.resources,
        requestProcessID,
        request: cleanReq,
      });

      if (cRes.requestStatus === 'GRANTED') {
        state.resources = {
          processCount: cRes.processCount,
          resourceCount: cRes.resourceCount,
          processIDs: cRes.processIDs,
          allocation: cRes.allocation,
          maximum: cRes.maximum,
          available: cRes.available,
        };
      }
      return cRes;
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/reset', async (_req, res, next) => {
  try {
    const result = await withStateLock(async (state) => {
      state.resources = createDefaultState().resources;
      return runCAction({
        action: 'bankers_check',
        ...state.resources,
      });
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
