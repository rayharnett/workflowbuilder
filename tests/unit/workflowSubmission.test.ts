import { describe, it, expect, beforeEach } from 'vitest';
import { POST } from '@/app/api/workflows/[id]/submit/route';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import AuditLog from '@/lib/models/AuditLog';
import mongoose from 'mongoose';

describe('Workflow Submission API', () => {
  beforeEach(async () => {
    await connectDB();
    // Clear collections before each test
    await Workflow.deleteMany({});
    await AuditLog.deleteMany({});
  });

  describe('POST /api/workflows/:id/submit', () => {
    it('should submit a draft workflow for approval', async () => {
      const mockWorkflowId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();
      const mockTeamId = new mongoose.Types.ObjectId();

      // Create a draft workflow
      const workflow = await Workflow.create({
        _id: mockWorkflowId,
        name: 'Test Workflow',
        description: 'Test workflow for submission',
        teamId: mockTeamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: mockUserId,
        createdAt: new Date(),
        lastModifiedBy: mockUserId,
        lastModifiedAt: new Date(),
      });

      // Create request
      const request = new Request(
        `http://localhost:3000/api/workflows/${mockWorkflowId}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: mockUserId.toString() }),
        }
      );

      // Call the API
      const response = await POST(request as any, {
        params: Promise.resolve({ id: mockWorkflowId.toString() }),
      });

      // Verify response
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.message).toBe('Workflow submitted for approval successfully');
      expect(data.workflow.status).toBe('pending_approval');
      expect(data.workflow.submittedAt).toBeDefined();
      expect(data.workflow.submittedBy).toBeDefined();

      // Verify workflow was updated in database
      const updatedWorkflow = await Workflow.findById(mockWorkflowId);
      expect(updatedWorkflow?.status).toBe('pending_approval');
      expect(updatedWorkflow?.submittedAt).toBeDefined();
      expect(updatedWorkflow?.submittedBy?.toString()).toBe(mockUserId.toString());

      // Verify audit log entry was created
      const auditEntry = await AuditLog.findOne({
        workflowId: mockWorkflowId,
        action: 'submitted',
      });
      expect(auditEntry).toBeDefined();
      expect(auditEntry?.action).toBe('submitted');
      expect(auditEntry?.changes).toBeDefined();
      expect(auditEntry?.changes?.length).toBeGreaterThan(0);
      expect(auditEntry?.changes?.[0].field).toBe('status');
      expect(auditEntry?.changes?.[0].oldValue).toBe('draft');
      expect(auditEntry?.changes?.[0].newValue).toBe('pending_approval');
    });

    it('should reject submission of non-draft workflow', async () => {
      const mockWorkflowId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();
      const mockTeamId = new mongoose.Types.ObjectId();

      // Create a workflow that's already pending approval
      const workflow = await Workflow.create({
        _id: mockWorkflowId,
        name: 'Test Workflow',
        description: 'Test workflow already submitted',
        teamId: mockTeamId,
        status: 'pending_approval',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: mockUserId,
        createdAt: new Date(),
        lastModifiedBy: mockUserId,
        lastModifiedAt: new Date(),
        submittedAt: new Date(),
        submittedBy: mockUserId,
      });

      // Create request
      const request = new Request(
        `http://localhost:3000/api/workflows/${mockWorkflowId}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: mockUserId.toString() }),
        }
      );

      // Call the API
      const response = await POST(request as any, {
        params: Promise.resolve({ id: mockWorkflowId.toString() }),
      });

      // Verify response
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('Cannot submit workflow with status');
      expect(data.error).toContain('pending_approval');
    });

    it('should return 404 for non-existent workflow', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();

      // Create request
      const request = new Request(
        `http://localhost:3000/api/workflows/${nonExistentId}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: mockUserId.toString() }),
        }
      );

      // Call the API
      const response = await POST(request as any, {
        params: Promise.resolve({ id: nonExistentId.toString() }),
      });

      // Verify response
      expect(response.status).toBe(404);
      const data = await response.json();
      expect(data.error).toBe('Workflow not found');
    });

    it('should return 400 for invalid workflow ID', async () => {
      const invalidId = 'invalid-id';
      const mockUserId = new mongoose.Types.ObjectId();

      // Create request
      const request = new Request(
        `http://localhost:3000/api/workflows/${invalidId}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: mockUserId.toString() }),
        }
      );

      // Call the API
      const response = await POST(request as any, {
        params: Promise.resolve({ id: invalidId }),
      });

      // Verify response
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Invalid workflow ID');
    });

    it('should use lastModifiedBy if userId is not provided', async () => {
      const mockWorkflowId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();
      const mockTeamId = new mongoose.Types.ObjectId();

      // Create a draft workflow
      const workflow = await Workflow.create({
        _id: mockWorkflowId,
        name: 'Test Workflow',
        description: 'Test workflow for submission',
        teamId: mockTeamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: mockUserId,
        createdAt: new Date(),
        lastModifiedBy: mockUserId,
        lastModifiedAt: new Date(),
      });

      // Create request without userId
      const request = new Request(
        `http://localhost:3000/api/workflows/${mockWorkflowId}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({}),
        }
      );

      // Call the API
      const response = await POST(request as any, {
        params: Promise.resolve({ id: mockWorkflowId.toString() }),
      });

      // Verify response
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.workflow.submittedBy.toString()).toBe(mockUserId.toString());
    });

    it('should record submission timestamp', async () => {
      const mockWorkflowId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();
      const mockTeamId = new mongoose.Types.ObjectId();

      const beforeSubmission = new Date();

      // Create a draft workflow
      const workflow = await Workflow.create({
        _id: mockWorkflowId,
        name: 'Test Workflow',
        description: 'Test workflow for submission',
        teamId: mockTeamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: mockUserId,
        createdAt: new Date(),
        lastModifiedBy: mockUserId,
        lastModifiedAt: new Date(),
      });

      // Create request
      const request = new Request(
        `http://localhost:3000/api/workflows/${mockWorkflowId}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: mockUserId.toString() }),
        }
      );

      // Call the API
      const response = await POST(request as any, {
        params: Promise.resolve({ id: mockWorkflowId.toString() }),
      });

      const afterSubmission = new Date();

      // Verify response
      expect(response.status).toBe(200);
      const data = await response.json();
      
      const submittedAt = new Date(data.workflow.submittedAt);
      expect(submittedAt.getTime()).toBeGreaterThanOrEqual(beforeSubmission.getTime());
      expect(submittedAt.getTime()).toBeLessThanOrEqual(afterSubmission.getTime());
    });
  });
});
