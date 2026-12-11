import { pathToFileURL } from 'node:url';
import { config } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';

export async function startServer() {
  await connectDB(config.mongoUri);

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`Triage API listening on http://localhost:${config.port} (${config.env})`);
  });

  // Close the HTTP server and DB connection cleanly on Ctrl+C / platform shutdown.
  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  return server;
}

// Start only when run directly (`node src/server.js`), not when imported.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
}
