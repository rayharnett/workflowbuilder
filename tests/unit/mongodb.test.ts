import { describe, it, expect } from 'vitest';
import connectDB from '@/lib/mongodb';
import mongoose from 'mongoose';

describe('MongoDB Connection', () => {
  it('should connect to MongoDB successfully', async () => {
    const connection = await connectDB();
    expect(connection).toBeDefined();
    expect(mongoose.connection.readyState).toBe(1); // 1 = connected
  });

  it('should reuse existing connection', async () => {
    const connection1 = await connectDB();
    const connection2 = await connectDB();
    expect(connection1).toBe(connection2);
  });
});
