/**
 * Zero-setup local run: starts an in-memory MongoDB, seeds demo data and starts the API.
 * No Atlas account or .env needed. Data is lost when the process stops.
 *
 *   npm run dev:memory
 */
import { MongoMemoryServer } from 'mongodb-memory-server';

const mongod = await MongoMemoryServer.create();

// Must be set BEFORE the app's config module is imported (dynamic imports below).
process.env.MONGODB_URI = mongod.getUri('triage');
process.env.JWT_SECRET ??= 'local-dev-only-secret-do-not-use-in-production';

const { startServer } = await import('../src/server.js');
const { seedDatabase, DEMO_PASSWORD } = await import('./seedData.js');

await startServer();
const counts = await seedDatabase();

console.log(
  `\nIn-memory database seeded with ${counts.users} users and ${counts.incidents} incidents.`,
);
console.log(`Demo login: alice@example.com / ${DEMO_PASSWORD}  (also bob@, carol@, dev@)\n`);

process.on('exit', () => {
  mongod.stop().catch(() => {});
});
