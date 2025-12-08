import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import mongoose from 'mongoose';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import AuditLog from '@/lib/models/AuditLog';
import { POST as createWorkflow } from '@/app/api/workflows/route';
import { PUT as updateWorkflow, DELETE as deleteWorkflow } from '@/app/api/workflows/[id]/route';
import { GET as getAuditLog } from '@/app/api/audit-log/route';

describe('Audit Logging System', () => {
  beforeEach(async () => {
    await connectDB();
    // Clear collections before each test
    await Workflow.deleteMany({});
    await AuditLog.deleteMany({});
  });

  afterEach(async () => {
    // Clean up after each test
    await Workflow.deleteMany({});
    await AuditLog.deleteMany({});
  });

  describe('Workflow Creation Audit', () => {
    it('should create audit log entry when workflow is created', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const request = {
        json: async () => ({
          name: 'Test Workflow',
          description: 'Test Description',
          teamId: teamId.toString(),
          userId: userId.toString(),
        }),
      };

      const response = await createWorkflow(request as any);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow).toBeDefined();

      // Check audit log entry was created
      const auditEntries = await AuditLog.find({ workflowId: data.workflow._id });
      expect(auditEntries.length).toBe(1);
      
      const auditEntry = auditEntries[0];
      expect(auditEntry.action).toBe('created');
      expect(auditEntry.workflowName).toBe('Test Workflow');
      expect(auditEntry.userId.toString()).toBe(userId.toString());
      expect(auditEntry.versionSnapshot).toBeDefined();
      expect(auditEntry.versionSnapshot?.name).toBe('Test Workflow');
      expect(auditEntry.versionSnapshot?.version).toBe(1);
    });
  });

  describe('Workflow Update Audit', () => {
    it('should create audit log entry when workflow is updated', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      // Create a workflow first
      const workflow = await Workflow.create({
        name: 'Original Name',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      // Update the workflow
      const updateRequest = {
        json: async () => ({
          name: 'Updated Name',
          nodes: [{ id: '1', type: 'test', position: { x: 0, y: 0 }, data: { label: 'Test', properties: {} } }],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          userId: userId.toString(),
        }),
      };

      const params = { id: workflow._id.toString() };
      const response = await updateWorkflow(updateRequest as any, { params: Promise.resolve(params) });
      const data = await response.json();

      expect(response.status).toBe(200);

      // Check audit log entries
      const auditEntries = await AuditLog.find({ workflowId: workflow._id }).sort({ timestamp: 1 });
      expect(auditEntries.length).toBe(1); // Only update entry (creation didn't create audit log in this test)
      
      const updateEntry = auditEntries[0];
      expect(updateEntry.action).toBe('updated');
      expect(updateEntry.workflowName).toBe('Updated Name');
      expect(updateEntry.changes).toBeDefined();
      expect(updateEntry.changes!.length).toBeGreaterThan(0);
      
      // Check that changes include name change
      const nameChange = updateEntry.changes!.find(c => c.field === 'name');
      expect(nameChange).toBeDefined();
      expect(nameChange!.oldValue).toBe('Original Name');
      expect(nameChange!.newValue).toBe('Updated Name');
      
      // Check version snapshot
      expect(updateEntry.versionSnapshot).toBeDefined();
      expect(updateEntry.versionSnapshot?.version).toBe(2);
    });

    it('should track node count changes in audit log', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'Test Workflow',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      // Add nodes
      const updateRequest = {
        json: async () => ({
          nodes: [
            { id: '1', type: 'test', position: { x: 0, y: 0 }, data: { label: 'Node 1', properties: {} } },
            { id: '2', type: 'test', position: { x: 100, y: 100 }, data: { label: 'Node 2', properties: {} } },
          ],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
        }),
      };

      const params = { id: workflow._id.toString() };
      await updateWorkflow(updateRequest as any, { params: Promise.resolve(params) });

      const auditEntries = await AuditLog.find({ workflowId: workflow._id });
      const updateEntry = auditEntries[0];
      
      const nodesChange = updateEntry.changes!.find(c => c.field === 'nodes');
      expect(nodesChange).toBeDefined();
      expect(nodesChange!.oldValue).toBe('0 nodes');
      expect(nodesChange!.newValue).toBe('2 nodes');
    });
  });

  describe('Workflow Deletion Audit', () => {
    it('should create audit log entry when workflow is deleted', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'To Be Deleted',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const workflowId = workflow._id;
      const params = { id: workflowId.toString() };
      const request = {};
      
      const response = await deleteWorkflow(request as any, { params: Promise.resolve(params) });
      expect(response.status).toBe(200);

      // Workflow should be deleted
      const deletedWorkflow = await Workflow.findById(workflowId);
      expect(deletedWorkflow).toBeNull();

      // But audit log should exist
      const auditEntries = await AuditLog.find({ workflowId });
      expect(auditEntries.length).toBe(1);
      
      const deleteEntry = auditEntries[0];
      expect(deleteEntry.action).toBe('deleted');
      expect(deleteEntry.workflowName).toBe('To Be Deleted');
      expect(deleteEntry.versionSnapshot).toBeDefined();
    });
  });

  describe('Audit Log API', () => {
    it('should retrieve audit log entries', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();
      const workflowId = new mongoose.Types.ObjectId();

      // Create some audit entries
      await AuditLog.create([
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'created',
          userId,
          userName: 'Test User',
          timestamp: new Date('2024-01-01'),
        },
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'updated',
          userId,
          userName: 'Test User',
          timestamp: new Date('2024-01-02'),
        },
      ]);

      const url = 'http://localhost:3000/api/audit-log';
      const request = {
        nextUrl: new URL(url),
      };

      const response = await getAuditLog(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.auditEntries).toBeDefined();
      expect(Array.isArray(data.auditEntries)).toBe(true);
      expect(data.auditEntries.length).toBe(2);
      
      // Should be sorted by timestamp descending (most recent first)
      expect(new Date(data.auditEntries[0].timestamp).getTime()).toBeGreaterThan(
        new Date(data.auditEntries[1].timestamp).getTime()
      );
    });

    it('should filter audit log by workflow ID', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workflow1Id = new mongoose.Types.ObjectId();
      const workflow2Id = new mongoose.Types.ObjectId();

      await AuditLog.create([
        {
          workflowId: workflow1Id,
          workflowName: 'Workflow 1',
          action: 'created',
          userId,
          userName: 'Test User',
        },
        {
          workflowId: workflow2Id,
          workflowName: 'Workflow 2',
          action: 'created',
          userId,
          userName: 'Test User',
        },
      ]);

      const url = `http://localhost:3000/api/audit-log?workflowId=${workflow1Id.toString()}`;
      const request = {
        nextUrl: new URL(url),
      };

      const response = await getAuditLog(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.auditEntries.length).toBe(1);
      expect(data.auditEntries[0].workflowName).toBe('Workflow 1');
    });

    it('should filter audit log by action type', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workflowId = new mongoose.Types.ObjectId();

      await AuditLog.create([
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'created',
          userId,
          userName: 'Test User',
        },
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'updated',
          userId,
          userName: 'Test User',
        },
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'deleted',
          userId,
          userName: 'Test User',
        },
      ]);

      const url = 'http://localhost:3000/api/audit-log?action=updated';
      const request = {
        nextUrl: new URL(url),
      };

      const response = await getAuditLog(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.auditEntries.length).toBe(1);
      expect(data.auditEntries[0].action).toBe('updated');
    });

    it('should filter audit log by date range', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workflowId = new mongoose.Types.ObjectId();

      await AuditLog.create([
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'created',
          userId,
          userName: 'Test User',
          timestamp: new Date('2024-01-01'),
        },
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'updated',
          userId,
          userName: 'Test User',
          timestamp: new Date('2024-01-15'),
        },
        {
          workflowId,
          workflowName: 'Test Workflow',
          action: 'deleted',
          userId,
          userName: 'Test User',
          timestamp: new Date('2024-02-01'),
        },
      ]);

      const url = 'http://localhost:3000/api/audit-log?startDate=2024-01-10&endDate=2024-01-20';
      const request = {
        nextUrl: new URL(url),
      };

      const response = await getAuditLog(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.auditEntries.length).toBe(1);
      expect(data.auditEntries[0].action).toBe('updated');
    });

    it('should support pagination', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workflowId = new mongoose.Types.ObjectId();

      // Create 10 audit entries
      const entries = Array.from({ length: 10 }, (_, i) => ({
        workflowId,
        workflowName: 'Test Workflow',
        action: 'updated' as const,
        userId,
        userName: 'Test User',
        timestamp: new Date(Date.now() + i * 1000),
      }));
      await AuditLog.create(entries);

      const url = 'http://localhost:3000/api/audit-log?page=1&limit=5';
      const request = {
        nextUrl: new URL(url),
      };

      const response = await getAuditLog(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.auditEntries.length).toBe(5);
      expect(data.pagination).toBeDefined();
      expect(data.pagination.page).toBe(1);
      expect(data.pagination.limit).toBe(5);
      expect(data.pagination.totalCount).toBe(10);
      expect(data.pagination.totalPages).toBe(2);
    });
  });
});
