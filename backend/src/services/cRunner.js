import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const C_BINARY_PATH = path.resolve(__dirname, '../../../c_api/api_runner');

export class CRunnerError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'CRunnerError';
    this.statusCode = statusCode;
  }
}

export function runCAction(payload, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(C_BINARY_PATH)) {
      reject(
        new CRunnerError(
          `C backend executable not found at ${C_BINARY_PATH}. Compile c_api/api_runner.c first.`,
          500
        )
      );
      return;
    }

    const child = spawn(C_BINARY_PATH, [], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let finished = false;

    const timer = setTimeout(() => {
      if (!finished) {
        finished = true;
        child.kill('SIGKILL');
        reject(new CRunnerError('C backend execution timed out.', 504));
      }
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', (err) => {
      if (!finished) {
        finished = true;
        clearTimeout(timer);
        reject(new CRunnerError(`Failed to start C backend: ${err.message}`, 500));
      }
    });

    child.on('close', (code) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);

      const trimmed = stdout.trim();
      if (!trimmed) {
        reject(
          new CRunnerError(
            stderr.trim() || `C backend exited with code ${code} without output.`,
            500
          )
        );
        return;
      }

      let parsed;
      try {
        parsed = JSON.parse(trimmed);
      } catch (err) {
        reject(
          new CRunnerError(
            `Invalid JSON from C backend: ${err.message}. Output: ${trimmed.slice(0, 200)}`,
            500
          )
        );
        return;
      }

      if (!parsed.ok) {
        reject(new CRunnerError(parsed.error || 'C backend returned an error.', 400));
        return;
      }

      resolve(parsed);
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}
