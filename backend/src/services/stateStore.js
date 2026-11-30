import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../../data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

export function createDefaultState() {
  return {
    processes: [
      { processID: 1, arrivalTime: 0, burstTime: 5, priority: 2, state: 'NEW' },
      { processID: 2, arrivalTime: 1, burstTime: 3, priority: 1, state: 'NEW' },
      { processID: 3, arrivalTime: 2, burstTime: 8, priority: 4, state: 'NEW' },
      { processID: 4, arrivalTime: 3, burstTime: 6, priority: 3, state: 'NEW' },
    ],
    lastSchedule: null,
    lastComparison: null,
    resources: {
      processCount: 5,
      resourceCount: 3,
      processIDs: [0, 1, 2, 3, 4],
      allocation: [
        [0, 1, 0],
        [2, 0, 0],
        [3, 0, 2],
        [2, 1, 1],
        [0, 0, 2],
      ],
      maximum: [
        [7, 5, 3],
        [3, 2, 2],
        [9, 0, 2],
        [2, 2, 2],
        [4, 3, 3],
      ],
      available: [3, 3, 2],
    },
  };
}

let writeQueue = Promise.resolve();

export async function readState() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STATE_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') {
      const initial = createDefaultState();
      await fs.writeFile(STATE_FILE, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    throw err;
  }
}

export async function withStateLock(updater) {
  const next = writeQueue.then(async () => {
    const state = await readState();
    const result = await updater(state);
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
    return result;
  });
  writeQueue = next.catch(() => {});
  return next;
}
