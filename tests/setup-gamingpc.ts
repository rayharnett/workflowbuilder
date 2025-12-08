import { beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import '@testing-library/jest-dom';

// Setup test environment
beforeAll(async () => {
  // Set test environment variables
  if (!process.env.MONGODB_URI) {
    process.env.MONGODB_URI = 'mongodb://localhost:27017/workflow-designer-test';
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
