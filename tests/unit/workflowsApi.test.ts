import { describe, it, expect, beforeEach } from 'vitest';
import { GET, POST } from '@/app/api/workflows/route';
import { GET as GET_BY_ID, PUT, DELETE } from '@/app/api/workflows/[id]/route';
import { POST as DUPLICATE } from '@/app/api/workflows/[id]/duplicate/route';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import mongoose from 'mongoose';

describe('Workflows API', () => {
  beforeEach(async () => {
    await connectDB();
    // Clear workflows collection before each test
    await Workflow.deleteMany({});
  });

  describe('GET /api/workflows', () => {
    it('should return all workflows for a team', async () => {
      // Create test workflows
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      await Workflow.create([
        {
          name: 'Workflow 1',
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
        },
        {
          name: 'Workflow 2',
          teamId,
          status: 'approved',
          version: 2,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
        },
      ]);

      // Create NextRequest with proper URL
      const url = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}`;
      const request = {
        nextUrl: new URL(url),
      };

      const response = await GET(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflows).toBeDefined();
      expect(Array.isArray(data.workflows)).toBe(true);
      expect(data.workflows.length).toBe(2);
      expect(data.workflows[0].name).toBeDefined();
      expect(data.workflows[0].status).toBeDefined();
    });

    it('should filter workflows by search query matching name', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      await Workflow.create([
        {
          name: 'User Authentication Flow',
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
        },
        {
          name: 'Data Processing Pipeline',
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
        },
        {
          name: 'Email Notification System',
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
        },
      ]);

      const url = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}&search=authentication`;
      const request = {
        nextUrl: new URL(url),
      };

      const response = await GET(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflows.length).toBe(1);
      expect(data.workflows[0].name).toBe('User Authentication Flow');
    });

    it('should filter workflows by status', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      await Workflow.create([
        {
          name: 'Draft Workflow',
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
        },
        {
          name: 'Approved Workflow',
          teamId,
          status: 'approved',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
        },
        {
          name: 'Pending Workflow',
          teamId,
          status: 'pending_approval',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
        },
      ]);

      const url = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}&status=approved`;
      const request = {
        nextUrl: new URL(url),
      };

      const response = await GET(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflows.length).toBe(1);
      expect(data.workflows[0].status).toBe('approved');
    });

    it('should filter workflows by date range', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      await Workflow.create([
        {
          name: 'Old Workflow',
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
          lastModifiedAt: new Date('2024-01-15'),
        },
        {
          name: 'Recent Workflow',
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
          lastModifiedAt: new Date('2024-06-15'),
        },
        {
          name: 'New Workflow',
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
          lastModifiedAt: new Date('2024-12-01'),
        },
      ]);

      const url = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}&startDate=2024-06-01&endDate=2024-12-31`;
      const request = {
        nextUrl: new URL(url),
      };

      const response = await GET(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflows.length).toBe(2);
      expect(data.workflows.some((w: any) => w.name === 'Recent Workflow')).toBe(true);
      expect(data.workflows.some((w: any) => w.name === 'New Workflow')).toBe(true);
      expect(data.workflows.some((w: any) => w.name === 'Old Workflow')).toBe(false);
    });

    it('should combine multiple filters', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      await Workflow.create([
        {
          name: 'Draft User Flow',
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
          lastModifiedAt: new Date('2024-06-15'),
        },
        {
          name: 'Approved User Flow',
          teamId,
          status: 'approved',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
          lastModifiedAt: new Date('2024-06-20'),
        },
        {
          name: 'Draft Data Flow',
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
          lastModifiedAt: new Date('2024-06-25'),
        },
      ]);

      const url = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}&search=user&status=draft&startDate=2024-06-01`;
      const request = {
        nextUrl: new URL(url),
      };

      const response = await GET(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflows.length).toBe(1);
      expect(data.workflows[0].name).toBe('Draft User Flow');
    });

    it('should return empty array when no workflows exist', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const url = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}`;
      const request = {
        nextUrl: new URL(url),
      };

      const response = await GET(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflows).toBeDefined();
      expect(Array.isArray(data.workflows)).toBe(true);
      expect(data.workflows.length).toBe(0);
    });

    it('should return workflows sorted by lastModifiedAt descending', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      // Create workflows with different timestamps
      const workflow1 = await Workflow.create({
        name: 'Older Workflow',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
        lastModifiedAt: new Date('2024-01-01'),
      });

      const workflow2 = await Workflow.create({
        name: 'Newer Workflow',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
        lastModifiedAt: new Date('2024-12-01'),
      });

      const url = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}`;
      const request = {
        nextUrl: new URL(url),
      };

      const response = await GET(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflows[0].name).toBe('Newer Workflow');
      expect(data.workflows[1].name).toBe('Older Workflow');
    });

    it('should support pagination with limit and offset', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      // Create 25 workflows
      const workflows = [];
      for (let i = 1; i <= 25; i++) {
        workflows.push({
          name: `Workflow ${i}`,
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
          lastModifiedAt: new Date(2024, 0, i), // Different dates for sorting
        });
      }
      await Workflow.create(workflows);

      // Test first page
      const url1 = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}&limit=10&offset=0`;
      const request1 = {
        nextUrl: new URL(url1),
      };

      const response1 = await GET(request1 as any);
      const data1 = await response1.json();

      expect(response1.status).toBe(200);
      expect(data1.workflows.length).toBe(10);
      expect(data1.totalCount).toBe(25);
      expect(data1.limit).toBe(10);
      expect(data1.offset).toBe(0);

      // Test second page
      const url2 = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}&limit=10&offset=10`;
      const request2 = {
        nextUrl: new URL(url2),
      };

      const response2 = await GET(request2 as any);
      const data2 = await response2.json();

      expect(response2.status).toBe(200);
      expect(data2.workflows.length).toBe(10);
      expect(data2.totalCount).toBe(25);
      expect(data2.limit).toBe(10);
      expect(data2.offset).toBe(10);

      // Test third page (partial)
      const url3 = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}&limit=10&offset=20`;
      const request3 = {
        nextUrl: new URL(url3),
      };

      const response3 = await GET(request3 as any);
      const data3 = await response3.json();

      expect(response3.status).toBe(200);
      expect(data3.workflows.length).toBe(5);
      expect(data3.totalCount).toBe(25);
      expect(data3.limit).toBe(10);
      expect(data3.offset).toBe(20);
    });

    it('should return all workflows when no limit is specified', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      // Create 30 workflows
      const workflows = [];
      for (let i = 1; i <= 30; i++) {
        workflows.push({
          name: `Workflow ${i}`,
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
        });
      }
      await Workflow.create(workflows);

      const url = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}`;
      const request = {
        nextUrl: new URL(url),
      };

      const response = await GET(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflows.length).toBe(30);
      expect(data.totalCount).toBe(30);
      expect(data.limit).toBeUndefined();
      expect(data.offset).toBe(0);
    });

    it('should combine pagination with filters', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      // Create 15 draft workflows and 10 approved workflows
      const workflows = [];
      for (let i = 1; i <= 15; i++) {
        workflows.push({
          name: `Draft Workflow ${i}`,
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
          lastModifiedAt: new Date(2024, 0, i),
        });
      }
      for (let i = 1; i <= 10; i++) {
        workflows.push({
          name: `Approved Workflow ${i}`,
          teamId,
          status: 'approved',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
          lastModifiedAt: new Date(2024, 1, i),
        });
      }
      await Workflow.create(workflows);

      // Filter by status and paginate
      const url = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}&status=draft&limit=10&offset=0`;
      const request = {
        nextUrl: new URL(url),
      };

      const response = await GET(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflows.length).toBe(10);
      expect(data.totalCount).toBe(15);
      expect(data.workflows.every((w: any) => w.status === 'draft')).toBe(true);
    });

    it('should handle offset beyond total count gracefully', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      // Create 5 workflows
      const workflows = [];
      for (let i = 1; i <= 5; i++) {
        workflows.push({
          name: `Workflow ${i}`,
          teamId,
          status: 'draft',
          version: 1,
          nodes: [],
          edges: [],
          viewport: { x: 0, y: 0, zoom: 1 },
          createdBy: userId,
          lastModifiedBy: userId,
        });
      }
      await Workflow.create(workflows);

      const url = `http://localhost:3000/api/workflows?teamId=${teamId.toString()}&limit=10&offset=100`;
      const request = {
        nextUrl: new URL(url),
      };

      const response = await GET(request as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflows.length).toBe(0);
      expect(data.totalCount).toBe(5);
    });
  });

  describe('POST /api/workflows', () => {
    it('should create a new workflow', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const request = new Request('http://localhost:3000/api/workflows', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Test Workflow',
          description: 'Test Description',
          teamId: teamId.toString(),
          userId: userId.toString(),
        }),
      });

      const response = await POST(request as any);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow).toBeDefined();
      expect(data.workflow.name).toBe('Test Workflow');
      expect(data.workflow.description).toBe('Test Description');
      expect(data.workflow.status).toBe('draft');
      expect(data.workflow.version).toBe(1);
      expect(data.workflow.nodes).toEqual([]);
      expect(data.workflow.edges).toEqual([]);
      expect(data.workflow.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it('should create workflow with default values when optional fields are missing', async () => {
      const request = new Request('http://localhost:3000/api/workflows', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Minimal Workflow',
        }),
      });

      const response = await POST(request as any);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow).toBeDefined();
      expect(data.workflow.name).toBe('Minimal Workflow');
      expect(data.workflow.status).toBe('draft');
      expect(data.workflow.version).toBe(1);
      expect(data.workflow.teamId).toBeDefined();
      expect(data.workflow.createdBy).toBeDefined();
    });

    it('should return 400 when name is missing', async () => {
      const request = new Request('http://localhost:3000/api/workflows', {
        method: 'POST',
        body: JSON.stringify({
          description: 'Missing name',
        }),
      });

      const response = await POST(request as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Workflow name is required');
    });

    it('should persist workflow to database', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const request = new Request('http://localhost:3000/api/workflows', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Persisted Workflow',
          teamId: teamId.toString(),
          userId: userId.toString(),
        }),
      });

      const response = await POST(request as any);
      const data = await response.json();

      // Verify workflow exists in database
      const savedWorkflow = await Workflow.findById(data.workflow._id);
      expect(savedWorkflow).toBeDefined();
      expect(savedWorkflow?.name).toBe('Persisted Workflow');
    });
  });

  describe('GET /api/workflows/:id', () => {
    it('should return a workflow by ID', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'Test Workflow',
        description: 'Test Description',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [
          {
            id: 'node-1',
            type: 'test-type',
            position: { x: 100, y: 100 },
            data: { label: 'Test Node', properties: {} },
          },
        ],
        edges: [
          {
            id: 'edge-1',
            source: 'node-1',
            target: 'node-2',
          },
        ],
        viewport: { x: 10, y: 20, zoom: 1.5 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`
      );

      const response = await GET_BY_ID(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflow).toBeDefined();
      expect(data.workflow.name).toBe('Test Workflow');
      expect(data.workflow.description).toBe('Test Description');
      expect(data.workflow.nodes).toHaveLength(1);
      expect(data.workflow.edges).toHaveLength(1);
      expect(data.workflow.viewport).toEqual({ x: 10, y: 20, zoom: 1.5 });
    });

    it('should return 404 when workflow does not exist', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      const request = new Request(
        `http://localhost:3000/api/workflows/${nonExistentId.toString()}`
      );

      const response = await GET_BY_ID(request as any, {
        params: Promise.resolve({ id: nonExistentId.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Workflow not found');
    });

    it('should return 400 when workflow ID is invalid', async () => {
      const invalidId = 'invalid-id';

      const request = new Request(
        `http://localhost:3000/api/workflows/${invalidId}`
      );

      const response = await GET_BY_ID(request as any, {
        params: Promise.resolve({ id: invalidId }),
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid workflow ID');
    });
  });

  describe('PUT /api/workflows/:id', () => {
    it('should update workflow nodes, edges, and viewport', async () => {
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

      const updatedNodes = [
        {
          id: 'node-1',
          type: 'test-type',
          position: { x: 100, y: 100 },
          data: { label: 'Updated Node', properties: { key: 'value' } },
        },
      ];

      const updatedEdges = [
        {
          id: 'edge-1',
          source: 'node-1',
          target: 'node-2',
        },
      ];

      const updatedViewport = { x: 50, y: 75, zoom: 1.2 };

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            nodes: updatedNodes,
            edges: updatedEdges,
            viewport: updatedViewport,
          }),
        }
      );

      const response = await PUT(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflow).toBeDefined();
      expect(data.workflow.nodes).toEqual(updatedNodes);
      expect(data.workflow.edges).toEqual(updatedEdges);
      expect(data.workflow.viewport).toEqual(updatedViewport);
    });

    it('should update workflow name and description', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'Original Name',
        description: 'Original Description',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            name: 'Updated Name',
            description: 'Updated Description',
          }),
        }
      );

      const response = await PUT(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflow.name).toBe('Updated Name');
      expect(data.workflow.description).toBe('Updated Description');
    });

    it('should update lastModifiedAt timestamp', async () => {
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
        lastModifiedAt: new Date('2024-01-01'),
      });

      const originalModifiedAt = workflow.lastModifiedAt;

      // Wait a bit to ensure timestamp difference
      await new Promise((resolve) => setTimeout(resolve, 10));

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            nodes: [{ id: 'node-1', type: 'test', position: { x: 0, y: 0 }, data: { label: 'Test', properties: {} } }],
            edges: [],
            viewport: { x: 0, y: 0, zoom: 1 },
          }),
        }
      );

      const response = await PUT(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(new Date(data.workflow.lastModifiedAt).getTime()).toBeGreaterThan(
        originalModifiedAt.getTime()
      );
    });

    it('should increment version number on update', async () => {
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

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            nodes: [{ id: 'node-1', type: 'test', position: { x: 0, y: 0 }, data: { label: 'Test', properties: {} } }],
            edges: [],
            viewport: { x: 0, y: 0, zoom: 1 },
          }),
        }
      );

      const response = await PUT(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflow.version).toBe(2);
      expect(data.version).toBe(2);
    });

    it('should update lastModifiedBy when userId is provided', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const originalUserId = new mongoose.Types.ObjectId();
      const newUserId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'Test Workflow',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: originalUserId,
        lastModifiedBy: originalUserId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            nodes: [],
            edges: [],
            viewport: { x: 0, y: 0, zoom: 1 },
            userId: newUserId.toString(),
          }),
        }
      );

      const response = await PUT(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflow.lastModifiedBy.toString()).toBe(newUserId.toString());
    });

    it('should serialize complete workflow state including all node properties', async () => {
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

      const complexNodes = [
        {
          id: 'node-1',
          type: 'llm-prompt',
          position: { x: 100, y: 200 },
          data: {
            label: 'LLM Prompt',
            properties: {
              prompt: 'Test prompt',
              temperature: 0.7,
              maxTokens: 100,
            },
          },
        },
        {
          id: 'node-2',
          type: 'data-fetch',
          position: { x: 300, y: 400 },
          data: {
            label: 'Fetch Data',
            properties: {
              url: 'https://api.example.com',
              method: 'GET',
              headers: { 'Content-Type': 'application/json' },
            },
          },
        },
      ];

      const complexEdges = [
        {
          id: 'edge-1',
          source: 'node-1',
          target: 'node-2',
          sourceHandle: 'output',
          targetHandle: 'input',
        },
      ];

      const complexViewport = { x: 150, y: 250, zoom: 1.5 };

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            nodes: complexNodes,
            edges: complexEdges,
            viewport: complexViewport,
          }),
        }
      );

      const response = await PUT(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflow.nodes).toEqual(complexNodes);
      expect(data.workflow.edges).toEqual(complexEdges);
      expect(data.workflow.viewport).toEqual(complexViewport);
      expect(data.workflow.nodes[0].data.properties.prompt).toBe('Test prompt');
      expect(data.workflow.nodes[1].data.properties.headers).toEqual({
        'Content-Type': 'application/json',
      });
    });

    it('should return 400 when nodes, edges, or viewport are missing in canvas update', async () => {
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

      // Test with only nodes
      const request1 = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            nodes: [],
          }),
        }
      );

      const response1 = await PUT(request1 as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data1 = await response1.json();

      expect(response1.status).toBe(400);
      expect(data1.error).toContain('nodes, edges, and viewport must all be provided');
    });

    it('should return 400 when nodes is not an array', async () => {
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

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            nodes: 'not-an-array',
            edges: [],
            viewport: { x: 0, y: 0, zoom: 1 },
          }),
        }
      );

      const response = await PUT(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Nodes must be an array');
    });

    it('should return 400 when viewport structure is invalid', async () => {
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

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            nodes: [],
            edges: [],
            viewport: { x: 'invalid', y: 0, zoom: 1 },
          }),
        }
      );

      const response = await PUT(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain('Viewport must contain x, y, and zoom as numbers');
    });

    it('should return 404 when workflow does not exist', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      const request = new Request(
        `http://localhost:3000/api/workflows/${nonExistentId.toString()}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            nodes: [],
          }),
        }
      );

      const response = await PUT(request as any, {
        params: Promise.resolve({ id: nonExistentId.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Workflow not found');
    });

    it('should return 400 when workflow ID is invalid', async () => {
      const invalidId = 'invalid-id';

      const request = new Request(
        `http://localhost:3000/api/workflows/${invalidId}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            nodes: [],
          }),
        }
      );

      const response = await PUT(request as any, {
        params: Promise.resolve({ id: invalidId }),
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid workflow ID');
    });
  });

  describe('DELETE /api/workflows/:id', () => {
    it('should delete an existing workflow', async () => {
      // Create a workflow to delete
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'Workflow to Delete',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`
      );

      const response = await DELETE(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.message).toBe('Workflow deleted successfully');

      // Verify workflow is deleted from database
      const deletedWorkflow = await Workflow.findById(workflow._id);
      expect(deletedWorkflow).toBeNull();
    });

    it('should return 404 when workflow does not exist', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      const request = new Request(
        `http://localhost:3000/api/workflows/${nonExistentId.toString()}`
      );

      const response = await DELETE(request as any, {
        params: Promise.resolve({ id: nonExistentId.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Workflow not found');
    });

    it('should return 400 when workflow ID is invalid', async () => {
      const invalidId = 'invalid-id';

      const request = new Request(
        `http://localhost:3000/api/workflows/${invalidId}`
      );

      const response = await DELETE(request as any, {
        params: Promise.resolve({ id: invalidId }),
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid workflow ID');
    });

    it('should only delete the specified workflow', async () => {
      // Create multiple workflows
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow1 = await Workflow.create({
        name: 'Workflow 1',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const workflow2 = await Workflow.create({
        name: 'Workflow 2',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      // Delete workflow1
      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow1._id.toString()}`
      );

      await DELETE(request as any, {
        params: Promise.resolve({ id: workflow1._id.toString() }),
      });

      // Verify workflow1 is deleted but workflow2 still exists
      const deletedWorkflow = await Workflow.findById(workflow1._id);
      const existingWorkflow = await Workflow.findById(workflow2._id);

      expect(deletedWorkflow).toBeNull();
      expect(existingWorkflow).toBeDefined();
      expect(existingWorkflow?.name).toBe('Workflow 2');
    });
  });

  describe('POST /api/workflows/:id/duplicate', () => {
    it('should duplicate a workflow with new ID and (Copy) suffix', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const originalWorkflow = await Workflow.create({
        name: 'Original Workflow',
        description: 'Original Description',
        teamId,
        status: 'approved',
        version: 5,
        nodes: [
          {
            id: 'node-1',
            type: 'test-type',
            position: { x: 100, y: 100 },
            data: { label: 'Test Node', properties: { key: 'value' } },
          },
        ],
        edges: [
          {
            id: 'edge-1',
            source: 'node-1',
            target: 'node-2',
          },
        ],
        viewport: { x: 50, y: 75, zoom: 1.5 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${originalWorkflow._id.toString()}/duplicate`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: userId.toString() }),
        }
      );

      const response = await DUPLICATE(request as any, {
        params: Promise.resolve({ id: originalWorkflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow).toBeDefined();
      expect(data.workflow._id).not.toBe(originalWorkflow._id.toString());
      expect(data.workflow.name).toBe('Original Workflow (Copy)');
      expect(data.workflow.description).toBe('Original Description');
      expect(data.message).toBe('Workflow duplicated successfully');
    });

    it('should set duplicated workflow status to draft', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const originalWorkflow = await Workflow.create({
        name: 'Approved Workflow',
        teamId,
        status: 'approved',
        version: 3,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${originalWorkflow._id.toString()}/duplicate`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: userId.toString() }),
        }
      );

      const response = await DUPLICATE(request as any, {
        params: Promise.resolve({ id: originalWorkflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow.status).toBe('draft');
    });

    it('should set duplicated workflow version to 1', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const originalWorkflow = await Workflow.create({
        name: 'Versioned Workflow',
        teamId,
        status: 'draft',
        version: 10,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${originalWorkflow._id.toString()}/duplicate`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: userId.toString() }),
        }
      );

      const response = await DUPLICATE(request as any, {
        params: Promise.resolve({ id: originalWorkflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow.version).toBe(1);
    });

    it('should preserve all nodes, connections, and properties', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const complexNodes = [
        {
          id: 'node-1',
          type: 'llm-prompt',
          position: { x: 100, y: 200 },
          data: {
            label: 'LLM Prompt',
            properties: {
              prompt: 'Test prompt',
              temperature: 0.7,
              maxTokens: 100,
            },
          },
        },
        {
          id: 'node-2',
          type: 'data-fetch',
          position: { x: 300, y: 400 },
          data: {
            label: 'Fetch Data',
            properties: {
              url: 'https://api.example.com',
              method: 'GET',
            },
          },
        },
      ];

      const complexEdges = [
        {
          id: 'edge-1',
          source: 'node-1',
          target: 'node-2',
          sourceHandle: 'output',
          targetHandle: 'input',
        },
      ];

      const complexViewport = { x: 150, y: 250, zoom: 1.5 };

      const originalWorkflow = await Workflow.create({
        name: 'Complex Workflow',
        teamId,
        status: 'draft',
        version: 1,
        nodes: complexNodes,
        edges: complexEdges,
        viewport: complexViewport,
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${originalWorkflow._id.toString()}/duplicate`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: userId.toString() }),
        }
      );

      const response = await DUPLICATE(request as any, {
        params: Promise.resolve({ id: originalWorkflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow.nodes).toEqual(complexNodes);
      expect(data.workflow.edges).toEqual(complexEdges);
      expect(data.workflow.viewport).toEqual(complexViewport);
      expect(data.workflow.nodes[0].data.properties.prompt).toBe('Test prompt');
      expect(data.workflow.nodes[1].data.properties.url).toBe('https://api.example.com');
    });

    it('should set creator to current user', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const originalUserId = new mongoose.Types.ObjectId();
      const newUserId = new mongoose.Types.ObjectId();

      const originalWorkflow = await Workflow.create({
        name: 'Original Workflow',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: originalUserId,
        lastModifiedBy: originalUserId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${originalWorkflow._id.toString()}/duplicate`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: newUserId.toString() }),
        }
      );

      const response = await DUPLICATE(request as any, {
        params: Promise.resolve({ id: originalWorkflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow.createdBy.toString()).toBe(newUserId.toString());
      expect(data.workflow.lastModifiedBy.toString()).toBe(newUserId.toString());
    });

    it('should create independent workflow that can be modified separately', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const originalWorkflow = await Workflow.create({
        name: 'Original Workflow',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [
          {
            id: 'node-1',
            type: 'test',
            position: { x: 0, y: 0 },
            data: { label: 'Original', properties: {} },
          },
        ],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${originalWorkflow._id.toString()}/duplicate`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: userId.toString() }),
        }
      );

      const response = await DUPLICATE(request as any, {
        params: Promise.resolve({ id: originalWorkflow._id.toString() }),
      });
      const data = await response.json();

      // Modify the duplicated workflow
      const duplicatedWorkflow = await Workflow.findById(data.workflow._id);
      if (duplicatedWorkflow) {
        duplicatedWorkflow.nodes[0].data.label = 'Modified';
        await duplicatedWorkflow.save();
      }

      // Verify original is unchanged
      const unchangedOriginal = await Workflow.findById(originalWorkflow._id);
      expect(unchangedOriginal?.nodes[0].data.label).toBe('Original');
    });

    it('should return 404 when original workflow does not exist', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      const request = new Request(
        `http://localhost:3000/api/workflows/${nonExistentId.toString()}/duplicate`,
        {
          method: 'POST',
          body: JSON.stringify({}),
        }
      );

      const response = await DUPLICATE(request as any, {
        params: Promise.resolve({ id: nonExistentId.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Workflow not found');
    });

    it('should return 400 when workflow ID is invalid', async () => {
      const invalidId = 'invalid-id';

      const request = new Request(
        `http://localhost:3000/api/workflows/${invalidId}/duplicate`,
        {
          method: 'POST',
          body: JSON.stringify({}),
        }
      );

      const response = await DUPLICATE(request as any, {
        params: Promise.resolve({ id: invalidId }),
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid workflow ID');
    });

    it('should persist duplicated workflow to database', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const originalWorkflow = await Workflow.create({
        name: 'Workflow to Duplicate',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${originalWorkflow._id.toString()}/duplicate`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: userId.toString() }),
        }
      );

      const response = await DUPLICATE(request as any, {
        params: Promise.resolve({ id: originalWorkflow._id.toString() }),
      });
      const data = await response.json();

      // Verify duplicated workflow exists in database
      const savedWorkflow = await Workflow.findById(data.workflow._id);
      expect(savedWorkflow).toBeDefined();
      expect(savedWorkflow?.name).toBe('Workflow to Duplicate (Copy)');
      expect(savedWorkflow?.status).toBe('draft');
      expect(savedWorkflow?.version).toBe(1);
    });
  });
});

  describe('POST /api/workflows/:id/export', () => {
    it('should export workflow as JSON with complete definition', async () => {
      const { POST: EXPORT } = await import('@/app/api/workflows/[id]/export/route');
      
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'Export Test Workflow',
        description: 'Test Description',
        teamId,
        status: 'draft',
        version: 3,
        nodes: [
          {
            id: 'node-1',
            type: 'test-type',
            position: { x: 100, y: 100 },
            data: { label: 'Test Node', properties: { key: 'value' } },
          },
        ],
        edges: [
          {
            id: 'edge-1',
            source: 'node-1',
            target: 'node-2',
          },
        ],
        viewport: { x: 50, y: 75, zoom: 1.5 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}/export`,
        {
          method: 'POST',
        }
      );

      const response = await EXPORT(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflow).toBeDefined();
      expect(data.workflow.name).toBe('Export Test Workflow');
      expect(data.workflow.description).toBe('Test Description');
      expect(data.workflow.nodes).toHaveLength(1);
      expect(data.workflow.nodes[0].id).toBe('node-1');
      expect(data.workflow.nodes[0].type).toBe('test-type');
      expect(data.workflow.edges).toHaveLength(1);
      expect(data.workflow.edges[0].id).toBe('edge-1');
      expect(data.workflow.viewport).toEqual({ x: 50, y: 75, zoom: 1.5 });
      expect(data.workflow.version).toBe(3);
      expect(data.workflow.exportedAt).toBeDefined();
      expect(data.workflow.exportedFrom).toBe('Workflow Designer');
      expect(data.filename).toBe('export_test_workflow_v3.json');
    });

    it('should return 404 when workflow does not exist', async () => {
      const { POST: EXPORT } = await import('@/app/api/workflows/[id]/export/route');
      
      const nonExistentId = new mongoose.Types.ObjectId();

      const request = new Request(
        `http://localhost:3000/api/workflows/${nonExistentId.toString()}/export`,
        {
          method: 'POST',
        }
      );

      const response = await EXPORT(request as any, {
        params: Promise.resolve({ id: nonExistentId.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Workflow not found');
    });

    it('should return 400 when workflow ID is invalid', async () => {
      const { POST: EXPORT } = await import('@/app/api/workflows/[id]/export/route');
      
      const invalidId = 'invalid-id';

      const request = new Request(
        `http://localhost:3000/api/workflows/${invalidId}/export`,
        {
          method: 'POST',
        }
      );

      const response = await EXPORT(request as any, {
        params: Promise.resolve({ id: invalidId }),
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid workflow ID');
    });

    it('should generate filename with sanitized workflow name', async () => {
      const { POST: EXPORT } = await import('@/app/api/workflows/[id]/export/route');
      
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'My Complex Workflow! @#$%',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}/export`,
        {
          method: 'POST',
        }
      );

      const response = await EXPORT(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.filename).toBe('my_complex_workflow_______v1.json');
    });
  });

  describe('POST /api/workflows/import', () => {
    it('should import workflow from JSON data', async () => {
      const { POST: IMPORT } = await import('@/app/api/workflows/import/route');
      
      const workflowData = {
        name: 'Imported Workflow',
        description: 'Imported Description',
        nodes: [
          {
            id: 'node-1',
            type: 'test-type',
            position: { x: 100, y: 100 },
            data: { label: 'Test Node', properties: { key: 'value' } },
          },
        ],
        edges: [
          {
            id: 'edge-1',
            source: 'node-1',
            target: 'node-2',
          },
        ],
        viewport: { x: 50, y: 75, zoom: 1.5 },
        version: 5,
        exportedFrom: 'Workflow Designer',
      };

      const request = new Request('http://localhost:3000/api/workflows/import', {
        method: 'POST',
        body: JSON.stringify({ workflowData }),
      });

      const response = await IMPORT(request as any);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow).toBeDefined();
      expect(data.workflow.name).toBe('Imported Workflow');
      expect(data.workflow.description).toBe('Imported Description');
      expect(data.workflow.nodes).toEqual(workflowData.nodes);
      expect(data.workflow.edges).toEqual(workflowData.edges);
      expect(data.workflow.viewport).toEqual(workflowData.viewport);
      expect(data.workflow.status).toBe('draft');
      expect(data.workflow.version).toBe(1); // Should start at version 1
      expect(data.message).toBe('Workflow imported successfully');
    });

    it('should create workflow as draft status', async () => {
      const { POST: IMPORT } = await import('@/app/api/workflows/import/route');
      
      const workflowData = {
        name: 'Imported Approved Workflow',
        status: 'approved', // This should be ignored
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
      };

      const request = new Request('http://localhost:3000/api/workflows/import', {
        method: 'POST',
        body: JSON.stringify({ workflowData }),
      });

      const response = await IMPORT(request as any);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow.status).toBe('draft');
    });

    it('should set version to 1 for imported workflows', async () => {
      const { POST: IMPORT } = await import('@/app/api/workflows/import/route');
      
      const workflowData = {
        name: 'Imported Versioned Workflow',
        version: 10, // This should be ignored
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
      };

      const request = new Request('http://localhost:3000/api/workflows/import', {
        method: 'POST',
        body: JSON.stringify({ workflowData }),
      });

      const response = await IMPORT(request as any);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow.version).toBe(1);
    });

    it('should use default viewport when not provided', async () => {
      const { POST: IMPORT } = await import('@/app/api/workflows/import/route');
      
      const workflowData = {
        name: 'Workflow Without Viewport',
        nodes: [],
        edges: [],
      };

      const request = new Request('http://localhost:3000/api/workflows/import', {
        method: 'POST',
        body: JSON.stringify({ workflowData }),
      });

      const response = await IMPORT(request as any);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it('should return 400 when workflow data is missing', async () => {
      const { POST: IMPORT } = await import('@/app/api/workflows/import/route');
      
      const request = new Request('http://localhost:3000/api/workflows/import', {
        method: 'POST',
        body: JSON.stringify({}),
      });

      const response = await IMPORT(request as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Workflow data is required');
    });

    it('should return 400 when workflow name is missing', async () => {
      const { POST: IMPORT } = await import('@/app/api/workflows/import/route');
      
      const workflowData = {
        description: 'Missing name',
        nodes: [],
        edges: [],
      };

      const request = new Request('http://localhost:3000/api/workflows/import', {
        method: 'POST',
        body: JSON.stringify({ workflowData }),
      });

      const response = await IMPORT(request as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Workflow name is required in the imported data');
    });

    it('should return 400 when nodes is not an array', async () => {
      const { POST: IMPORT } = await import('@/app/api/workflows/import/route');
      
      const workflowData = {
        name: 'Invalid Nodes',
        nodes: 'not-an-array',
        edges: [],
      };

      const request = new Request('http://localhost:3000/api/workflows/import', {
        method: 'POST',
        body: JSON.stringify({ workflowData }),
      });

      const response = await IMPORT(request as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Nodes must be an array');
    });

    it('should return 400 when edges is not an array', async () => {
      const { POST: IMPORT } = await import('@/app/api/workflows/import/route');
      
      const workflowData = {
        name: 'Invalid Edges',
        nodes: [],
        edges: 'not-an-array',
      };

      const request = new Request('http://localhost:3000/api/workflows/import', {
        method: 'POST',
        body: JSON.stringify({ workflowData }),
      });

      const response = await IMPORT(request as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Edges must be an array');
    });

    it('should return 400 when viewport structure is invalid', async () => {
      const { POST: IMPORT } = await import('@/app/api/workflows/import/route');
      
      const workflowData = {
        name: 'Invalid Viewport',
        nodes: [],
        edges: [],
        viewport: { x: 'invalid', y: 0, zoom: 1 },
      };

      const request = new Request('http://localhost:3000/api/workflows/import', {
        method: 'POST',
        body: JSON.stringify({ workflowData }),
      });

      const response = await IMPORT(request as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain('Viewport must contain x, y, and zoom as numbers');
    });

    it('should persist imported workflow to database', async () => {
      const { POST: IMPORT } = await import('@/app/api/workflows/import/route');
      
      const workflowData = {
        name: 'Persisted Import',
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
      };

      const request = new Request('http://localhost:3000/api/workflows/import', {
        method: 'POST',
        body: JSON.stringify({ workflowData }),
      });

      const response = await IMPORT(request as any);
      const data = await response.json();

      // Verify workflow exists in database
      const savedWorkflow = await Workflow.findById(data.workflow._id);
      expect(savedWorkflow).toBeDefined();
      expect(savedWorkflow?.name).toBe('Persisted Import');
      expect(savedWorkflow?.status).toBe('draft');
      expect(savedWorkflow?.version).toBe(1);
    });

    it('should preserve complex node properties during import', async () => {
      const { POST: IMPORT } = await import('@/app/api/workflows/import/route');
      
      const complexNodes = [
        {
          id: 'node-1',
          type: 'llm-prompt',
          position: { x: 100, y: 200 },
          data: {
            label: 'LLM Prompt',
            properties: {
              prompt: 'Test prompt',
              temperature: 0.7,
              maxTokens: 100,
              nested: {
                key: 'value',
                array: [1, 2, 3],
              },
            },
          },
        },
      ];

      const workflowData = {
        name: 'Complex Import',
        nodes: complexNodes,
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
      };

      const request = new Request('http://localhost:3000/api/workflows/import', {
        method: 'POST',
        body: JSON.stringify({ workflowData }),
      });

      const response = await IMPORT(request as any);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.workflow.nodes).toEqual(complexNodes);
      expect(data.workflow.nodes[0].data.properties.prompt).toBe('Test prompt');
      expect(data.workflow.nodes[0].data.properties.nested.array).toEqual([1, 2, 3]);
    });
  });
