import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import mongoose from 'mongoose';
import connectDB from '@/lib/mongodb';
import AuditLog from '@/lib/models/AuditLog';
import { GET as getAuditLog } from '@/app/api/audit-log/route';

describe('Audit Log Viewer Integration', () => {
  beforeEach(async () => {
    await connectDB();
    await AuditLog.deleteMany({});
  });

  afterEach(async () => {
    await AuditLog.deleteMany({});
  });

  describe('Audit Log Display', () => {
    it('should display all required fields for audit entries', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workflowId = new mongoose.Types.ObjectId();

      // Create audit entry with all fields
      await AuditLog.create({
        workflowId,
        workflowName: 'Test Workflow',
        action: 'updated',
        userId,
        userName: 'John Doe',
        timestamp: new Date('2024-01-15T10:30:00Z'),
        changes: [
          { field: 'name', oldValue: 'Old Name', newValue: 'New Name' },
          { field: 'status', oldValue: 'draft', newValue: 'approved' },
        ],
        versionSnapshot: {
          name: 'New Name',
          status: 'approved',
          version: 2,
          nodes: [{ id: '1', type: 'test', position: { x: 0, y: 0 }, data: {} }],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          lastModifiedBy: 'John Doe',
          lastModifiedAt: new Date('2024-01-15T10:30:00Z'),
        },
        comments: 'Updated workflow for testing',
        metadata: { source: 'test' },
      });

      const url = 'http://localhost:3000/api/audit-log';
      const request = { nextUrl: new URL(url) };

      const response = await getAuditLog(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.auditEntries.length).toBe(1);

      const entry = data.auditEntries[0];
      
      // Verify all required fields are present
      expect(entry.workflowName).toBe('Test Workflow');
      expect(entry.action).toBe('updated');
      expect(entry.userName).toBe('John Doe');
      expect(entry.timestamp).toBeDefined();
      expect(entry.changes).toBeDefined();
      expect(entry.changes.length).toBe(2);
      expect(entry.versionSnapshot).toBeDefined();
      expect(entry.comments).toBe('Updated workflow for testing');
      expect(entry.metadata).toBeDefined();
    });

    it('should support filtering by workflow name', async () => {
      const userId = new mongoose.Types.ObjectId();

      await AuditLog.create([
        {
          workflowId: new mongoose.Types.ObjectId(),
          workflowName: 'Customer Onboarding',
          action: 'created' as const,
          userId,
          userName: 'User 1',
        },
        {
          workflowId: new mongoose.Types.ObjectId(),
          workflowName: 'Employee Offboarding',
          action: 'created' as const,
          userId,
          userName: 'User 2',
        },
        {
          workflowId: new mongoose.Types.ObjectId(),
          workflowName: 'Customer Support',
          action: 'created' as const,
          userId,
          userName: 'User 3',
        },
      ]);

      const url = 'http://localhost:3000/api/audit-log?workflowName=Customer';
      const request = { nextUrl: new URL(url) };

      const response = await getAuditLog(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.auditEntries.length).toBe(2);
      expect(data.auditEntries.every((e: any) => e.workflowName.includes('Customer'))).toBe(true);
    });

    it('should support filtering by multiple criteria', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workflowId = new mongoose.Types.ObjectId();

      await AuditLog.create([
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'created',
          userId,
          userName: 'User 1',
          timestamp: new Date('2024-01-01'),
        },
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'updated',
          userId,
          userName: 'User 1',
          timestamp: new Date('2024-01-15'),
        },
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'approved',
          userId,
          userName: 'User 1',
          timestamp: new Date('2024-02-01'),
        },
      ]);

      // Filter by action and date range
      const url = 'http://localhost:3000/api/audit-log?action=updated&startDate=2024-01-10&endDate=2024-01-20';
      const request = { nextUrl: new URL(url) };

      const response = await getAuditLog(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.auditEntries.length).toBe(1);
      expect(data.auditEntries[0].action).toBe('updated');
    });
  });

  describe('Audit Log Ordering', () => {
    it('should return entries in chronological order (most recent first)', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workflowId = new mongoose.Types.ObjectId();

      const timestamps = [
        new Date('2024-01-01T10:00:00Z'),
        new Date('2024-01-02T10:00:00Z'),
        new Date('2024-01-03T10:00:00Z'),
        new Date('2024-01-04T10:00:00Z'),
        new Date('2024-01-05T10:00:00Z'),
      ];

      // Create entries in random order
      await AuditLog.create([
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'created',
          userId,
          userName: 'User',
          timestamp: timestamps[2],
        },
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'updated',
          userId,
          userName: 'User',
          timestamp: timestamps[0],
        },
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'updated',
          userId,
          userName: 'User',
          timestamp: timestamps[4],
        },
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'updated',
          userId,
          userName: 'User',
          timestamp: timestamps[1],
        },
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'approved',
          userId,
          userName: 'User',
          timestamp: timestamps[3],
        },
      ]);

      const url = 'http://localhost:3000/api/audit-log';
      const request = { nextUrl: new URL(url) };

      const response = await getAuditLog(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.auditEntries.length).toBe(5);

      // Verify chronological order (most recent first)
      for (let i = 0; i < data.auditEntries.length - 1; i++) {
        const current = new Date(data.auditEntries[i].timestamp).getTime();
        const next = new Date(data.auditEntries[i + 1].timestamp).getTime();
        expect(current).toBeGreaterThanOrEqual(next);
      }

      // Verify the order matches expected (newest to oldest)
      expect(new Date(data.auditEntries[0].timestamp).getTime()).toBe(timestamps[4].getTime());
      expect(new Date(data.auditEntries[4].timestamp).getTime()).toBe(timestamps[0].getTime());
    });
  });

  describe('Export Functionality', () => {
    it('should retrieve all necessary data for CSV export', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workflowId = new mongoose.Types.ObjectId();

      await AuditLog.create([
        {
          workflowId,
          workflowName: 'Workflow 1',
          action: 'created',
          userId,
          userName: 'User 1',
          timestamp: new Date('2024-01-01'),
          changes: [{ field: 'name', oldValue: '', newValue: 'Workflow 1' }],
          comments: 'Initial creation',
        },
        {
          workflowId,
          workflowName: 'Workflow 1',
          action: 'updated',
          userId,
          userName: 'User 2',
          timestamp: new Date('2024-01-02'),
          changes: [
            { field: 'name', oldValue: 'Workflow 1', newValue: 'Updated Workflow' },
            { field: 'status', oldValue: 'draft', newValue: 'approved' },
          ],
          comments: 'Updated for production',
        },
      ]);

      const url = 'http://localhost:3000/api/audit-log';
      const request = { nextUrl: new URL(url) };

      const response = await getAuditLog(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.auditEntries.length).toBe(2);

      // Verify all fields needed for CSV export are present
      data.auditEntries.forEach((entry: any) => {
        expect(entry.timestamp).toBeDefined();
        expect(entry.workflowName).toBeDefined();
        expect(entry.action).toBeDefined();
        expect(entry.userName).toBeDefined();
        // Changes and comments are optional but should be defined if present
        if (entry.changes) {
          expect(Array.isArray(entry.changes)).toBe(true);
        }
      });
    });
  });

  describe('Detailed View Data', () => {
    it('should provide complete before/after states for detailed view', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workflowId = new mongoose.Types.ObjectId();

      const beforeState = {
        name: 'Original Workflow',
        description: 'Original description',
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        lastModifiedBy: 'User 1',
        lastModifiedAt: new Date('2024-01-01'),
      };

      const afterState = {
        name: 'Updated Workflow',
        description: 'Updated description',
        status: 'approved' as const,
        version: 2,
        nodes: [{ id: '1', type: 'test', position: { x: 0, y: 0 }, data: {} }],
        edges: [{ id: 'e1', source: '1', target: '2' }],
        viewport: { x: 10, y: 20, zoom: 1.5 },
        lastModifiedBy: 'User 2',
        lastModifiedAt: new Date('2024-01-02'),
      };

      await AuditLog.create({
        workflowId,
        workflowName: 'Updated Workflow',
        action: 'updated',
        userId,
        userName: 'User 2',
        timestamp: new Date('2024-01-02'),
        changes: [
          { field: 'name', oldValue: beforeState.name, newValue: afterState.name },
          { field: 'description', oldValue: beforeState.description, newValue: afterState.description },
          { field: 'status', oldValue: beforeState.status, newValue: afterState.status },
          { field: 'nodes', oldValue: '0 nodes', newValue: '1 nodes' },
          { field: 'edges', oldValue: '0 connections', newValue: '1 connections' },
        ],
        versionSnapshot: afterState,
        comments: 'Major update with new nodes',
      });

      const url = 'http://localhost:3000/api/audit-log';
      const request = { nextUrl: new URL(url) };

      const response = await getAuditLog(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.auditEntries.length).toBe(1);

      const entry = data.auditEntries[0];
      
      // Verify changes show before/after states
      expect(entry.changes).toBeDefined();
      expect(entry.changes.length).toBe(5);
      
      const nameChange = entry.changes.find((c: any) => c.field === 'name');
      expect(nameChange.oldValue).toBe('Original Workflow');
      expect(nameChange.newValue).toBe('Updated Workflow');

      // Verify version snapshot contains complete state
      expect(entry.versionSnapshot).toBeDefined();
      expect(entry.versionSnapshot.name).toBe(afterState.name);
      expect(entry.versionSnapshot.status).toBe(afterState.status);
      expect(entry.versionSnapshot.version).toBe(afterState.version);
      expect(entry.versionSnapshot.nodes.length).toBe(1);
      expect(entry.versionSnapshot.edges.length).toBe(1);
    });
  });
});
