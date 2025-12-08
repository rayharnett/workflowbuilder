import { describe, it, expect, beforeEach } from 'vitest';
import { GET } from '@/app/api/workflows/pending/route';
import { POST as APPROVE } from '@/app/api/workflows/[id]/approve/route';
import { POST as REJECT } from '@/app/api/workflows/[id]/reject/route';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import Team from '@/lib/models/Team';
import AuditLog from '@/lib/models/AuditLog';
import mongoose from 'mongoose';

describe('Approval Queue API', () => {
  beforeEach(async () => {
    await connectDB();
    // Clear collections before each test
    await Workflow.deleteMany({});
    await Team.deleteMany({});
    await AuditLog.deleteMany({});
  });

  describe('GET /api/workflows/pending', () => {
    it('should return workflows with pending_approval status', async () => {
      const mockTeamId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();

      // Create workflows with different statuses
      await Workflow.create([
        {
          name: 'Pending Workflow 1',
          teamId: mockTeamId,
          status: 'pending_approval',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: mockUserId,
          lastModifiedBy: mockUserId,
          submittedAt: new Date(),
          submittedBy: mockUserId,
        },
        {
          name: 'Pending Workflow 2',
          teamId: mockTeamId,
          status: 'pending_approval',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: mockUserId,
          lastModifiedBy: mockUserId,
          submittedAt: new Date(),
          submittedBy: mockUserId,
        },
        {
          name: 'Draft Workflow',
          teamId: mockTeamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: mockUserId,
          lastModifiedBy: mockUserId,
        },
        {
          name: 'Approved Workflow',
          teamId: mockTeamId,
          status: 'approved',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: mockUserId,
          lastModifiedBy: mockUserId,
          approvedAt: new Date(),
          approvedBy: mockUserId,
        },
      ]);

      // Create request
      const url = new URL(`http://localhost:3000/api/workflows/pending?teamId=${mockTeamId}`);
      const request = {
        nextUrl: url,
      };

      // Call the API
      const response = await GET(request as any);

      // Verify response
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.workflows).toBeDefined();
      expect(data.workflows.length).toBe(2);
      expect(data.workflows.every((w: any) => w.status === 'pending_approval')).toBe(true);
    });

    it('should check approver permissions', async () => {
      const mockTeamId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();

      // Create team with approver
      await Team.create({
        _id: mockTeamId,
        name: 'Test Team',
        members: [
          {
            userId: mockUserId,
            userName: 'Test Approver',
            email: 'approver@test.com',
            role: 'business_approver',
            addedAt: new Date(),
          },
        ],
      });

      // Create request with userId
      const url = new URL(`http://localhost:3000/api/workflows/pending?teamId=${mockTeamId}&userId=${mockUserId}`);
      const request = {
        nextUrl: url,
      };

      // Call the API
      const response = await GET(request as any);

      // Verify response
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.hasApproverPermission).toBe(true);
    });

    it('should return false for non-approver permissions', async () => {
      const mockTeamId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();

      // Create team with regular member
      await Team.create({
        _id: mockTeamId,
        name: 'Test Team',
        members: [
          {
            userId: mockUserId,
            userName: 'Test Member',
            email: 'member@test.com',
            role: 'member',
            addedAt: new Date(),
          },
        ],
      });

      // Create request with userId
      const url = new URL(`http://localhost:3000/api/workflows/pending?teamId=${mockTeamId}&userId=${mockUserId}`);
      const request = {
        nextUrl: url,
      };

      // Call the API
      const response = await GET(request as any);

      // Verify response
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.hasApproverPermission).toBe(false);
    });

    it('should sort workflows by submission date (most recent first)', async () => {
      const mockTeamId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();

      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

      // Create workflows with different submission dates
      await Workflow.create([
        {
          name: 'Oldest Workflow',
          teamId: mockTeamId,
          status: 'pending_approval',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: mockUserId,
          lastModifiedBy: mockUserId,
          submittedAt: twoDaysAgo,
          submittedBy: mockUserId,
        },
        {
          name: 'Newest Workflow',
          teamId: mockTeamId,
          status: 'pending_approval',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: mockUserId,
          lastModifiedBy: mockUserId,
          submittedAt: now,
          submittedBy: mockUserId,
        },
        {
          name: 'Middle Workflow',
          teamId: mockTeamId,
          status: 'pending_approval',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: mockUserId,
          lastModifiedBy: mockUserId,
          submittedAt: yesterday,
          submittedBy: mockUserId,
        },
      ]);

      // Create request
      const url = new URL(`http://localhost:3000/api/workflows/pending?teamId=${mockTeamId}`);
      const request = {
        nextUrl: url,
      };

      // Call the API
      const response = await GET(request as any);

      // Verify response
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.workflows.length).toBe(3);
      expect(data.workflows[0].name).toBe('Newest Workflow');
      expect(data.workflows[1].name).toBe('Middle Workflow');
      expect(data.workflows[2].name).toBe('Oldest Workflow');
    });
  });

  describe('POST /api/workflows/:id/approve', () => {
    it('should approve a pending workflow', async () => {
      const mockWorkflowId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();
      const mockTeamId = new mongoose.Types.ObjectId();

      // Create a pending workflow
      await Workflow.create({
        _id: mockWorkflowId,
        name: 'Test Workflow',
        teamId: mockTeamId,
        status: 'pending_approval',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: mockUserId,
        lastModifiedBy: mockUserId,
        submittedAt: new Date(),
        submittedBy: mockUserId,
      });

      // Create request
      const request = new Request(
        `http://localhost:3000/api/workflows/${mockWorkflowId}/approve`,
        {
          method: 'POST',
          body: JSON.stringify({
            userId: mockUserId.toString(),
            comments: 'Looks good!',
          }),
        }
      );

      // Call the API
      const response = await APPROVE(request as any, {
        params: Promise.resolve({ id: mockWorkflowId.toString() }),
      });

      // Verify response
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.message).toBe('Workflow approved successfully');
      expect(data.workflow.status).toBe('approved');
      expect(data.workflow.approvedAt).toBeDefined();
      expect(data.workflow.approvedBy).toBeDefined();
      expect(data.workflow.approvalComments).toBe('Looks good!');

      // Verify workflow was updated in database
      const updatedWorkflow = await Workflow.findById(mockWorkflowId);
      expect(updatedWorkflow?.status).toBe('approved');
      expect(updatedWorkflow?.approvedAt).toBeDefined();
      expect(updatedWorkflow?.approvedBy?.toString()).toBe(mockUserId.toString());

      // Verify audit log entry was created
      const auditEntry = await AuditLog.findOne({
        workflowId: mockWorkflowId,
        action: 'approved',
      });
      expect(auditEntry).toBeDefined();
      expect(auditEntry?.action).toBe('approved');
    });

    it('should reject approval of non-pending workflow', async () => {
      const mockWorkflowId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();
      const mockTeamId = new mongoose.Types.ObjectId();

      // Create a draft workflow
      await Workflow.create({
        _id: mockWorkflowId,
        name: 'Test Workflow',
        teamId: mockTeamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: mockUserId,
        lastModifiedBy: mockUserId,
      });

      // Create request
      const request = new Request(
        `http://localhost:3000/api/workflows/${mockWorkflowId}/approve`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: mockUserId.toString() }),
        }
      );

      // Call the API
      const response = await APPROVE(request as any, {
        params: Promise.resolve({ id: mockWorkflowId.toString() }),
      });

      // Verify response
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('Cannot approve workflow with status');
    });

    it('should allow approval without comments', async () => {
      const mockWorkflowId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();
      const mockTeamId = new mongoose.Types.ObjectId();

      // Create a pending workflow
      await Workflow.create({
        _id: mockWorkflowId,
        name: 'Test Workflow',
        teamId: mockTeamId,
        status: 'pending_approval',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: mockUserId,
        lastModifiedBy: mockUserId,
        submittedAt: new Date(),
        submittedBy: mockUserId,
      });

      // Create request without comments
      const request = new Request(
        `http://localhost:3000/api/workflows/${mockWorkflowId}/approve`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: mockUserId.toString() }),
        }
      );

      // Call the API
      const response = await APPROVE(request as any, {
        params: Promise.resolve({ id: mockWorkflowId.toString() }),
      });

      // Verify response
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.workflow.status).toBe('approved');
    });
  });

  describe('POST /api/workflows/:id/reject', () => {
    it('should reject a pending workflow with comments', async () => {
      const mockWorkflowId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();
      const mockTeamId = new mongoose.Types.ObjectId();

      // Create a pending workflow
      await Workflow.create({
        _id: mockWorkflowId,
        name: 'Test Workflow',
        teamId: mockTeamId,
        status: 'pending_approval',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: mockUserId,
        lastModifiedBy: mockUserId,
        submittedAt: new Date(),
        submittedBy: mockUserId,
      });

      // Create request
      const request = new Request(
        `http://localhost:3000/api/workflows/${mockWorkflowId}/reject`,
        {
          method: 'POST',
          body: JSON.stringify({
            userId: mockUserId.toString(),
            comments: 'Needs more work on the validation logic',
          }),
        }
      );

      // Call the API
      const response = await REJECT(request as any, {
        params: Promise.resolve({ id: mockWorkflowId.toString() }),
      });

      // Verify response
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.message).toBe('Workflow rejected successfully');
      expect(data.workflow.status).toBe('draft');
      expect(data.workflow.rejectedAt).toBeDefined();
      expect(data.workflow.rejectedBy).toBeDefined();
      expect(data.workflow.approvalComments).toBe('Needs more work on the validation logic');

      // Verify workflow was updated in database
      const updatedWorkflow = await Workflow.findById(mockWorkflowId);
      expect(updatedWorkflow?.status).toBe('draft');
      expect(updatedWorkflow?.rejectedAt).toBeDefined();
      expect(updatedWorkflow?.rejectedBy?.toString()).toBe(mockUserId.toString());

      // Verify audit log entry was created
      const auditEntry = await AuditLog.findOne({
        workflowId: mockWorkflowId,
        action: 'rejected',
      });
      expect(auditEntry).toBeDefined();
      expect(auditEntry?.action).toBe('rejected');
      expect(auditEntry?.comments).toBe('Needs more work on the validation logic');
    });

    it('should require comments for rejection', async () => {
      const mockWorkflowId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();
      const mockTeamId = new mongoose.Types.ObjectId();

      // Create a pending workflow
      await Workflow.create({
        _id: mockWorkflowId,
        name: 'Test Workflow',
        teamId: mockTeamId,
        status: 'pending_approval',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: mockUserId,
        lastModifiedBy: mockUserId,
        submittedAt: new Date(),
        submittedBy: mockUserId,
      });

      // Create request without comments
      const request = new Request(
        `http://localhost:3000/api/workflows/${mockWorkflowId}/reject`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: mockUserId.toString() }),
        }
      );

      // Call the API
      const response = await REJECT(request as any, {
        params: Promise.resolve({ id: mockWorkflowId.toString() }),
      });

      // Verify response
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Rejection comments are required');
    });

    it('should reject empty comments for rejection', async () => {
      const mockWorkflowId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();
      const mockTeamId = new mongoose.Types.ObjectId();

      // Create a pending workflow
      await Workflow.create({
        _id: mockWorkflowId,
        name: 'Test Workflow',
        teamId: mockTeamId,
        status: 'pending_approval',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: mockUserId,
        lastModifiedBy: mockUserId,
        submittedAt: new Date(),
        submittedBy: mockUserId,
      });

      // Create request with empty comments
      const request = new Request(
        `http://localhost:3000/api/workflows/${mockWorkflowId}/reject`,
        {
          method: 'POST',
          body: JSON.stringify({
            userId: mockUserId.toString(),
            comments: '   ',
          }),
        }
      );

      // Call the API
      const response = await REJECT(request as any, {
        params: Promise.resolve({ id: mockWorkflowId.toString() }),
      });

      // Verify response
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Rejection comments are required');
    });

    it('should reject rejection of non-pending workflow', async () => {
      const mockWorkflowId = new mongoose.Types.ObjectId();
      const mockUserId = new mongoose.Types.ObjectId();
      const mockTeamId = new mongoose.Types.ObjectId();

      // Create an approved workflow
      await Workflow.create({
        _id: mockWorkflowId,
        name: 'Test Workflow',
        teamId: mockTeamId,
        status: 'approved',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: mockUserId,
        lastModifiedBy: mockUserId,
        approvedAt: new Date(),
        approvedBy: mockUserId,
      });

      // Create request
      const request = new Request(
        `http://localhost:3000/api/workflows/${mockWorkflowId}/reject`,
        {
          method: 'POST',
          body: JSON.stringify({
            userId: mockUserId.toString(),
            comments: 'Rejecting',
          }),
        }
      );

      // Call the API
      const response = await REJECT(request as any, {
        params: Promise.resolve({ id: mockWorkflowId.toString() }),
      });

      // Verify response
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('Cannot reject workflow with status');
    });
  });
});
