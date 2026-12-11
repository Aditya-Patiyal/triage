/**
 * Seeds the database in MONGODB_URI with demo users and incidents.
 *
 *   npm run seed            -> seeds only if the database is empty
 *   npm run seed -- --reset -> WIPES users/incidents first, then seeds
 */
import { config } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Incident } from '../src/models/Incident.js';
import { User } from '../src/models/User.js';
import { seedDatabase, DEMO_PASSWORD } from './seedData.js';

const reset = process.argv.includes('--reset');

await connectDB(config.mongoUri);

try {
  const existing =
    (await User.estimatedDocumentCount()) + (await Incident.estimatedDocumentCount());
  if (existing > 0 && !reset) {
    console.log('Database already has data. Run `npm run seed -- --reset` to wipe it and reseed.');
  } else {
    const counts = await seedDatabase();
    console.log(`Seeded ${counts.users} users and ${counts.incidents} incidents.`);
    console.log(`Log in as alice@example.com / ${DEMO_PASSWORD}`);
  }
} finally {
  await disconnectDB();
}
