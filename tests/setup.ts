import { beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';

// Setup test environment
beforeAll(async () => {
  // Set test environment variables
  process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/workflow-designer-test';
  // NODE_ENV is read-only in some environments, so we use Object.defineProperty
  if (process.env.NODE_ENV !== 'test') {
    Object.defineProperty(process.env, 'NODE_ENV', {
      value: 'test',
      writable: true,
    });
  }
});

// Cleanup after each test
afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      await collections[key].deleteMany({});
    }
  }
});

// Cleanup after all tests
afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.close();
  }
});
