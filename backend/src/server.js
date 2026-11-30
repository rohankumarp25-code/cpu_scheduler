import cors from 'cors';
import express from 'express';
import processRoutes from './routes/processRoutes.js';
import resourceRoutes from './routes/resourceRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import { CRunnerError } from './services/cRunner.js';

const app = express();
const PORT = Number(process.env.PORT) || 5001;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'cpu-scheduler-api', port: PORT });
});

app.use('/api/processes', processRoutes);
app.use('/api', scheduleRoutes);
app.use('/api/resources', resourceRoutes);

// Handle malformed JSON bodies cleanly
app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
    return;
  }
  if (err instanceof CRunnerError) {
    res.status(err.statusCode).json({ ok: false, error: err.message });
    return;
  }
  console.error('[API Error]', err);
  res.status(500).json({ ok: false, error: err.message || 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Express API running at http://localhost:${PORT}`);
});
