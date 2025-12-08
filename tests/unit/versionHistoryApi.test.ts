import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import mongoose from 'mongoose';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import AuditLog from '@/lib/models/AuditLog';
import { GET as getVersions } from '@/app/api/workflows/[id]/versions/route';
import { POST as restoreVersion } from '@/app/api/workflows/[id]/restore/route';
import { createAuditLogEntry, createVersionSnapshot } from '@/lib/services/auditLogger';

describe('Version History API', () => {
  let testWorkflowId: mongoose.Types.ObjectId;
  let testUserId: mongoose.Types.ObjectId;
  let testTeamId: mongoose.Types.ObjectId;

  beforeEach(async () => {
    await connectDB();
    
    // Clear collections
    await Workflow.deleteMany({});
    await AuditLog.deleteMany({});

    // Create test IDs
    testUserId = new mongoose.Types.ObjectId();
    testTeamId = new mongoose.Types.ObjectId();

    // Create a test workflow
    const workflow = await Workflow.create({
      name: 'Test Workflow',
      description: 'Test workflow for version history',
      teamId: testTeamId,
      status: 'draft',
      version: 1,
      nodes: [
        {
          id: 'node-1',
          type: 'start',
          position: { x: 100, y: 100 },
          data: { label: 'Start', properties: {} },
        },
      ],
      edges: [],
      viewport: { x: 0, y: 0, zoom: 1 },
      createdBy: testUserId,
      lastModifiedBy: testUserId,
    });

    testWorkflowId = workflow._id as mongoose.Types.ObjectId;

    // Create initial version in audit log
    await createAuditLogEntry({
      workflowId: testWorkflowId,
      workflowName: workflow.name,
      action: 'created',
      userId: testUserId,
      userName: 'Test User',
      versionSnapshot: createVersionSnapshot(workflow),
    });
  });

  afterEach(async () => {
    // Clean up test data
    await Workflow.deleteMany({});
    await AuditLog.deleteMany({});
  });

  describe('GET /api/workflows/:id/versions', () => {
    it('should return version history for a workflow', async () => {
      const request = {} as any;
      const params = Promise.resolve({ id: testWorkflowId.toString() });

      const response = await getVersions(request, { params });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.versions).toBeDefined();
      expect(Array.isArray(data.versions)).toBe(true);
      expect(data.versions.length).toBe(1);
      expect(data.versions[0].version).toBe(1);
      expect(data.versions[0].action).toBe('created');
    });

    it('should return versions in descending order (most recent first)', async () => {
      // Create multiple versions
      for (let i = 2; i <= 4; i++) {
        const workflow = await Workflow.findByIdAndUpdate(
          testWorkflowId,
          {
            version: i,
            name: `Version ${i}`,
            lastModifiedAt: new Date(),
          },
          { new: true }
        );

        await createAuditLogEntry({
          workflowId: testWorkflowId,
          workflowName: workflow!.name,
          action: 'updated',
          userId: testUserId,
          userName: 'Test User',
          versionSnapshot: createVersionSnapshot(workflow!),
        });
      }

      const request = {} as any;
      const params = Promise.resolve({ id: testWorkflowId.toString() });

      const response = await getVersions(request, { params });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.versions.length).toBe(4);
      expect(data.versions[0].version).toBe(4); // Most recent
      expect(data.versions[3].version).toBe(1); // Oldest
    });

    it('should return 400 for invalid workflow ID', async () => {
      const request = {} as any;
      const params = Promise.resolve({ id: 'invalid-id' });

      const response = await getVersions(request, { params });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid workflow ID');
    });

    it('should return empty array for workflow with no versions', async () => {
      const newWorkflowId = new mongoose.Types.ObjectId();

      const request = {} as any;
      const params = Promise.resolve({ id: newWorkflowId.toString() });

      const response = await getVersions(request, { params });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.versions).toEqual([]);
    });

    it('should include version metadata in response', async () => {
      const request = {} as any;
      const params = Promise.resolve({ id: testWorkflowId.toString() });

      const response = await getVersions(request, { params });
      const data = await response.json();

      const version = data.versions[0];
      expect(version._id).toBeDefined();
      expect(version.version).toBeDefined();
      expect(version.action).toBeDefined();
      expect(version.editor).toBeDefined();
      expect(version.editorId).toBeDefined();
      expect(version.timestamp).toBeDefined();
      expect(version.snapshot).toBeDefined();
    });
  });

  describe('POST /api/workflows/:id/restore', () => {
    beforeEach(async () => {
      // Create version 2
      const v2Workflow = await Workflow.findByIdAndUpdate(
        testWorkflowId,
        {
          name: 'Version 2',
          version: 2,
          nodes: [
            {
              id: 'node-1',
              type: 'start',
              position: { x: 100, y: 100 },
              data: { label: 'Start', properties: {} },
            },
            {
              id: 'node-2',
              type: 'end',
              position: { x: 300, y: 100 },
              data: { label: 'End', properties: {} },
            },
          ],
          lastModifiedAt: new Date(),
        },
        { new: true }
      );

      await createAuditLogEntry({
        workflowId: testWorkflowId,
        workflowName: v2Workflow!.name,
        action: 'updated',
        userId: testUserId,
        userName: 'Test User',
        versionSnapshot: createVersionSnapshot(v2Workflow!),
      });
    });

    it('should restore workflow to previous version', async () => {
      const request = {
        json: async () => ({
          versionNumber: 1,
          userId: testUserId.toString(),
        }),
      } as any;
      const params = Promise.resolve({ id: testWorkflowId.toString() });

      const response = await restoreVersion(request, { params });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflow).toBeDefined();
      expect(data.workflow.name).toBe('Test Workflow'); // Restored to version 1
      expect(data.workflow.nodes.length).toBe(1); // Version 1 had 1 node
      expect(data.workflow.version).toBe(3); // New version number
      expect(data.message).toContain('version 1');
    });

    it('should create audit entry on restoration', async () => {
      const request = {
        json: async () => ({
          versionNumber: 1,
          userId: testUserId.toString(),
        }),
      } as any;
      const params = Promise.resolve({ id: testWorkflowId.toString() });

      await restoreVersion(request, { params });

      // Check for restoration audit entry
      const restorationEntry = await AuditLog.findOne({
        workflowId: testWorkflowId,
        action: 'restored',
      });

      expect(restorationEntry).toBeTruthy();
      expect(restorationEntry!.comments).toContain('version 1');
      expect(restorationEntry!.metadata?.restoredFromVersion).toBe(1);
    });

    it('should increment version number on restoration', async () => {
      const currentWorkflow = await Workflow.findById(testWorkflowId);
      const currentVersion = currentWorkflow!.version;

      const request = {
        json: async () => ({
          versionNumber: 1,
          userId: testUserId.toString(),
        }),
      } as any;
      const params = Promise.resolve({ id: testWorkflowId.toString() });

      const response = await restoreVersion(request, { params });
      const data = await response.json();

      expect(data.workflow.version).toBe(currentVersion + 1);
    });

    it('should return 400 for invalid workflow ID', async () => {
      const request = {
        json: async () => ({
          versionNumber: 1,
          userId: testUserId.toString(),
        }),
      } as any;
      const params = Promise.resolve({ id: 'invalid-id' });

      const response = await restoreVersion(request, { params });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid workflow ID');
    });

    it('should return 400 when version number is missing', async () => {
      const request = {
        json: async () => ({
          userId: testUserId.toString(),
        }),
      } as any;
      const params = Promise.resolve({ id: testWorkflowId.toString() });

      const response = await restoreVersion(request, { params });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Version number is required');
    });

    it('should return 404 for non-existent workflow', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      const request = {
        json: async () => ({
          versionNumber: 1,
          userId: testUserId.toString(),
        }),
      } as any;
      const params = Promise.resolve({ id: nonExistentId.toString() });

      const response = await restoreVersion(request, { params });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Workflow not found');
    });

    it('should return 404 for non-existent version', async () => {
      const request = {
        json: async () => ({
          versionNumber: 999,
          userId: testUserId.toString(),
        }),
      } as any;
      const params = Promise.resolve({ id: testWorkflowId.toString() });

      const response = await restoreVersion(request, { params });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Version not found');
    });

    it('should restore all workflow properties from snapshot', async () => {
      const request = {
        json: async () => ({
          versionNumber: 1,
          userId: testUserId.toString(),
        }),
      } as any;
      const params = Promise.resolve({ id: testWorkflowId.toString() });

      const response = await restoreVersion(request, { params });
      const data = await response.json();

      const restoredWorkflow = data.workflow;
      expect(restoredWorkflow.name).toBe('Test Workflow');
      expect(restoredWorkflow.description).toBe('Test workflow for version history');
      expect(restoredWorkflow.nodes.length).toBe(1);
      expect(restoredWorkflow.edges.length).toBe(0);
      expect(restoredWorkflow.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
    });
  });
});
