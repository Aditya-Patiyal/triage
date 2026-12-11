// Phase 0 placeholder: proves the server boots. Phase 1 replaces this with
// a proper app.js / server.js split, DB connection and error handling.
import 'dotenv/config';
import express from 'express';

const app = express();
const PORT = process.env.PORT || 5050;

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

app.listen(PORT, () => {
  console.log(`Triage API listening on http://localhost:${PORT}`);
});
