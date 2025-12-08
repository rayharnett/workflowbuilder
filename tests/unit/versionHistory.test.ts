import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import mongoose from 'mongoose';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import AuditLog from '@/lib/models/AuditLog';
import { createAuditLogEntry, createVersionSnapshot } from '@/lib/services/auditLogger';

describe('Version History', () => {
  let testWorkflowId: mongoose.Types.ObjectId;
  let testUserId: mongoose.Types.ObjectId;
  let testTeamId: mongoose.Types.ObjectId;

  beforeEach(async () => {
    await connectDB();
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

  describe('Version Snapshots', () => {
    it('should create version snapshot on workflow update', async () => {
      const workflow = await Workflow.findById(testWorkflowId);
      expect(workflow).toBeTruthy();

      // Update workflow
      const updatedWorkflow = await Workflow.findByIdAndUpdate(
        testWorkflowId,
        {
          name: 'Updated Workflow',
          version: 2,
          lastModifiedAt: new Date(),
        },
        { new: true }
      );

      // Create audit entry with snapshot
      await createAuditLogEntry({
        workflowId: testWorkflowId,
        workflowName: updatedWorkflow!.name,
        action: 'updated',
        userId: testUserId,
        userName: 'Test User',
        versionSnapshot: createVersionSnapshot(updatedWorkflow!),
      });

      // Verify audit log has snapshot
      const auditEntries = await AuditLog.find({
        workflowId: testWorkflowId,
        versionSnapshot: { $exists: true },
      });

      expect(auditEntries.length).toBe(2); // created + updated
      expect(auditEntries[0].versionSnapshot).toBeTruthy();
    });

    it('should store complete workflow state in snapshot', async () => {
      const workflow = await Workflow.findById(testWorkflowId);
      const snapshot = createVersionSnapshot(workflow!);

      expect(snapshot.name).toBe(workflow!.name);
      expect(snapshot.description).toBe(workflow!.description);
      expect(snapshot.status).toBe(workflow!.status);
      expect(snapshot.version).toBe(workflow!.version);
      expect(snapshot.nodes).toEqual(workflow!.nodes);
      expect(snapshot.edges).toEqual(workflow!.edges);
      expect(snapshot.viewport).toEqual(workflow!.viewport);
    });
  });

  describe('Version Retrieval', () => {
    it('should retrieve all versions for a workflow', async () => {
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

      // Retrieve versions
      const versions = await AuditLog.find({
        workflowId: testWorkflowId,
        versionSnapshot: { $exists: true },
      }).sort({ timestamp: -1 });

      expect(versions.length).toBe(4); // 1 created + 3 updated
      expect(versions[0].versionSnapshot?.version).toBe(4); // Most recent first
      expect(versions[3].versionSnapshot?.version).toBe(1); // Oldest last
    });

    it('should return empty array for workflow with no versions', async () => {
      const newWorkflowId = new mongoose.Types.ObjectId();

      const versions = await AuditLog.find({
        workflowId: newWorkflowId,
        versionSnapshot: { $exists: true },
      });

      expect(versions.length).toBe(0);
    });
  });

  describe('Version Restoration', () => {
    it('should restore workflow to previous version', async () => {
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

      // Create version 3
      const v3Workflow = await Workflow.findByIdAndUpdate(
        testWorkflowId,
        {
          name: 'Version 3',
          version: 3,
          nodes: [
            {
              id: 'node-1',
              type: 'start',
              position: { x: 100, y: 100 },
              data: { label: 'Start', properties: {} },
            },
          ],
          lastModifiedAt: new Date(),
        },
        { new: true }
      );

      await createAuditLogEntry({
        workflowId: testWorkflowId,
        workflowName: v3Workflow!.name,
        action: 'updated',
        userId: testUserId,
        userName: 'Test User',
        versionSnapshot: createVersionSnapshot(v3Workflow!),
      });

      // Get version 2 snapshot
      const v2Entry = await AuditLog.findOne({
        workflowId: testWorkflowId,
        'versionSnapshot.version': 2,
      });

      expect(v2Entry).toBeTruthy();
      expect(v2Entry!.versionSnapshot).toBeTruthy();

      // Restore to version 2
      const snapshot = v2Entry!.versionSnapshot!;
      const restoredWorkflow = await Workflow.findByIdAndUpdate(
        testWorkflowId,
        {
          name: snapshot.name,
          description: snapshot.description,
          nodes: snapshot.nodes,
          edges: snapshot.edges,
          viewport: snapshot.viewport,
          version: 4, // New version number
          lastModifiedAt: new Date(),
        },
        { new: true }
      );

      expect(restoredWorkflow!.name).toBe('Version 2');
      expect(restoredWorkflow!.nodes.length).toBe(2);
      expect(restoredWorkflow!.version).toBe(4);
    });

    it('should create audit entry on restoration', async () => {
      // Create version 2
      const v2Workflow = await Workflow.findByIdAndUpdate(
        testWorkflowId,
        {
          name: 'Version 2',
          version: 2,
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

      // Restore to version 1
      const v1Entry = await AuditLog.findOne({
        workflowId: testWorkflowId,
        'versionSnapshot.version': 1,
      });

      const snapshot = v1Entry!.versionSnapshot!;
      const restoredWorkflow = await Workflow.findByIdAndUpdate(
        testWorkflowId,
        {
          name: snapshot.name,
          version: 3,
          lastModifiedAt: new Date(),
        },
        { new: true }
      );

      // Create restoration audit entry
      await createAuditLogEntry({
        workflowId: testWorkflowId,
        workflowName: restoredWorkflow!.name,
        action: 'restored',
        userId: testUserId,
        userName: 'Test User',
        versionSnapshot: createVersionSnapshot(restoredWorkflow!),
        comments: 'Restored from version 1',
        metadata: {
          restoredFromVersion: 1,
          previousVersion: 2,
          newVersion: 3,
        },
      });

      // Verify restoration audit entry
      const restorationEntry = await AuditLog.findOne({
        workflowId: testWorkflowId,
        action: 'restored',
      });

      expect(restorationEntry).toBeTruthy();
      expect(restorationEntry!.action).toBe('restored');
      expect(restorationEntry!.comments).toContain('version 1');
      expect(restorationEntry!.metadata?.restoredFromVersion).toBe(1);
    });

    it('should increment version number on restoration', async () => {
      const currentWorkflow = await Workflow.findById(testWorkflowId);
      const currentVersion = currentWorkflow!.version;

      // Get version 1 snapshot
      const v1Entry = await AuditLog.findOne({
        workflowId: testWorkflowId,
        'versionSnapshot.version': 1,
      });

      // Restore
      const snapshot = v1Entry!.versionSnapshot!;
      const restoredWorkflow = await Workflow.findByIdAndUpdate(
        testWorkflowId,
        {
          name: snapshot.name,
          version: currentVersion + 1,
          lastModifiedAt: new Date(),
        },
        { new: true }
      );

      expect(restoredWorkflow!.version).toBe(currentVersion + 1);
    });
  });

  describe('Version Comparison', () => {
    it('should identify differences between versions', async () => {
      // Create version 2 with changes
      const v2Workflow = await Workflow.findByIdAndUpdate(
        testWorkflowId,
        {
          name: 'Updated Name',
          description: 'New description',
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

      // Get both versions
      const versions = await AuditLog.find({
        workflowId: testWorkflowId,
        versionSnapshot: { $exists: true },
      }).sort({ timestamp: 1 });

      const v1 = versions[0].versionSnapshot!;
      const v2 = versions[1].versionSnapshot!;

      // Compare
      expect(v1.name).not.toBe(v2.name);
      expect(v1.description).not.toBe(v2.description);
      expect(v1.nodes.length).toBe(1);
      expect(v2.nodes.length).toBe(2);
    });
  });

  describe('Version Metadata', () => {
    it('should store editor information with each version', async () => {
      const versions = await AuditLog.find({
        workflowId: testWorkflowId,
        versionSnapshot: { $exists: true },
      });

      expect(versions[0].userId).toEqual(testUserId);
      expect(versions[0].userName).toBe('Test User');
      expect(versions[0].timestamp).toBeInstanceOf(Date);
    });

    it('should store action type with each version', async () => {
      const versions = await AuditLog.find({
        workflowId: testWorkflowId,
        versionSnapshot: { $exists: true },
      });

      expect(versions[0].action).toBe('created');
    });
  });
});
