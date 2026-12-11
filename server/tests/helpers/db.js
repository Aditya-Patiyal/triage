import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;

/** Starts a throwaway in-memory MongoDB and connects Mongoose to it. */
export async function connectTestDB() {
  // Generous launch timeout: on a busy machine mongod can take >10s (the default) to start,
  // which would fail the whole suite in beforeAll.
  mongod = await MongoMemoryServer.create({ instance: { launchTimeout: 30_000 } });
  await mongoose.connect(mongod.getUri());
  // Make sure unique indexes exist before tests that rely on them run.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

/** Empties every collection between tests so each test starts clean. */
export async function clearTestDB() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

export async function closeTestDB() {
  await mongoose.disconnect();
  await mongod?.stop();
}
