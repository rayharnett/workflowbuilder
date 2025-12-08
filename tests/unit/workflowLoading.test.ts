import { describe, it, expect, beforeEach } from 'vitest';
import { GET } from '@/app/api/workflows/[id]/route';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import mongoose from 'mongoose';

describe('Workflow Loading and Deserialization', () => {
  beforeEach(async () => {
    await connectDB();
    // Clear workflows collection before each test
    await Workflow.deleteMany({});
  });

  describe('GET /api/workflows/:id - Deserialization', () => {
    it('should load and deserialize a complete workflow with all canvas state', async () => {
      // Create a workflow with complete canvas state
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflowData = {
        name: 'Complete Workflow',
        description: 'A workflow with full canvas state',
        teamId,
        status: 'draft' as const,
        version: 1,
        nodes: [
          {
            id: 'node-1',
            type: 'llm-prompt',
            position: { x: 100, y: 200 },
            data: {
              label: 'LLM Prompt Node',
              properties: {
                prompt: 'Generate a summary',
                temperature: 0.7,
                maxTokens: 500,
              },
            },
          },
          {
            id: 'node-2',
            type: 'data-transform',
            position: { x: 400, y: 200 },
            data: {
              label: 'Transform Data',
              properties: {
                transformType: 'json',
                mapping: { input: 'output' },
              },
            },
          },
        ],
        edges: [
          {
            id: 'edge-1',
            source: 'node-1',
            target: 'node-2',
            sourceHandle: 'output',
            targetHandle: 'input',
          },
        ],
        viewport: { x: 50, y: 100, zoom: 1.5 },
        createdBy: userId,
        lastModifiedBy: userId,
      };

      const workflow = await Workflow.create(workflowData);

      // Fetch the workflow
      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`
      );

      const response = await GET(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      // Verify response structure
      expect(response.status).toBe(200);
      expect(data.workflow).toBeDefined();

      // Verify workflow metadata
      expect(data.workflow.name).toBe('Complete Workflow');
      expect(data.workflow.description).toBe('A workflow with full canvas state');
      expect(data.workflow.status).toBe('draft');
      expect(data.workflow.version).toBe(1);

      // Verify nodes are deserialized correctly
      expect(data.workflow.nodes).toHaveLength(2);
      expect(data.workflow.nodes[0].id).toBe('node-1');
      expect(data.workflow.nodes[0].type).toBe('llm-prompt');
      expect(data.workflow.nodes[0].position).toEqual({ x: 100, y: 200 });
      expect(data.workflow.nodes[0].data.label).toBe('LLM Prompt Node');
      expect(data.workflow.nodes[0].data.properties.prompt).toBe('Generate a summary');
      expect(data.workflow.nodes[0].data.properties.temperature).toBe(0.7);
      expect(data.workflow.nodes[0].data.properties.maxTokens).toBe(500);

      expect(data.workflow.nodes[1].id).toBe('node-2');
      expect(data.workflow.nodes[1].type).toBe('data-transform');
      expect(data.workflow.nodes[1].position).toEqual({ x: 400, y: 200 });
      expect(data.workflow.nodes[1].data.properties.transformType).toBe('json');
      expect(data.workflow.nodes[1].data.properties.mapping).toEqual({ input: 'output' });

      // Verify edges are deserialized correctly
      expect(data.workflow.edges).toHaveLength(1);
      expect(data.workflow.edges[0].id).toBe('edge-1');
      expect(data.workflow.edges[0].source).toBe('node-1');
      expect(data.workflow.edges[0].target).toBe('node-2');
      expect(data.workflow.edges[0].sourceHandle).toBe('output');
      expect(data.workflow.edges[0].targetHandle).toBe('input');

      // Verify viewport is deserialized correctly
      expect(data.workflow.viewport).toEqual({ x: 50, y: 100, zoom: 1.5 });
    });

    it('should load workflow with empty canvas state', async () => {
      // Create a new workflow with no nodes or edges
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'Empty Workflow',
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

      const response = await GET(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflow.nodes).toEqual([]);
      expect(data.workflow.edges).toEqual([]);
      expect(data.workflow.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it('should preserve complex nested properties in nodes', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'Complex Properties Workflow',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [
          {
            id: 'node-1',
            type: 'api-call',
            position: { x: 0, y: 0 },
            data: {
              label: 'API Call',
              properties: {
                url: 'https://api.example.com/data',
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': 'Bearer token123',
                },
                body: {
                  query: 'test',
                  filters: ['active', 'verified'],
                  pagination: {
                    page: 1,
                    limit: 10,
                  },
                },
                retryConfig: {
                  maxRetries: 3,
                  backoff: 'exponential',
                },
              },
            },
          },
        ],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`
      );

      const response = await GET(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      
      const node = data.workflow.nodes[0];
      expect(node.data.properties.headers).toEqual({
        'Content-Type': 'application/json',
        'Authorization': 'Bearer token123',
      });
      expect(node.data.properties.body.filters).toEqual(['active', 'verified']);
      expect(node.data.properties.body.pagination).toEqual({
        page: 1,
        limit: 10,
      });
      expect(node.data.properties.retryConfig.maxRetries).toBe(3);
    });

    it('should load workflow with multiple edges between different nodes', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'Multi-Edge Workflow',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [
          {
            id: 'start',
            type: 'start',
            position: { x: 0, y: 0 },
            data: { label: 'Start', properties: {} },
          },
          {
            id: 'process-1',
            type: 'process',
            position: { x: 200, y: 0 },
            data: { label: 'Process 1', properties: {} },
          },
          {
            id: 'process-2',
            type: 'process',
            position: { x: 200, y: 200 },
            data: { label: 'Process 2', properties: {} },
          },
          {
            id: 'end',
            type: 'end',
            position: { x: 400, y: 100 },
            data: { label: 'End', properties: {} },
          },
        ],
        edges: [
          {
            id: 'edge-1',
            source: 'start',
            target: 'process-1',
          },
          {
            id: 'edge-2',
            source: 'start',
            target: 'process-2',
          },
          {
            id: 'edge-3',
            source: 'process-1',
            target: 'end',
          },
          {
            id: 'edge-4',
            source: 'process-2',
            target: 'end',
          },
        ],
        viewport: { x: 0, y: 0, zoom: 1 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`
      );

      const response = await GET(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflow.nodes).toHaveLength(4);
      expect(data.workflow.edges).toHaveLength(4);
      
      // Verify edge connections
      const edges = data.workflow.edges;
      expect(edges.find((e: any) => e.id === 'edge-1')).toEqual({
        id: 'edge-1',
        source: 'start',
        target: 'process-1',
      });
      expect(edges.find((e: any) => e.id === 'edge-2')).toEqual({
        id: 'edge-2',
        source: 'start',
        target: 'process-2',
      });
    });

    it('should preserve viewport state with custom zoom and pan', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'Custom Viewport Workflow',
        teamId,
        status: 'draft',
        version: 1,
        nodes: [
          {
            id: 'node-1',
            type: 'test',
            position: { x: 1000, y: 1000 },
            data: { label: 'Far Node', properties: {} },
          },
        ],
        edges: [],
        viewport: { x: -500, y: -500, zoom: 0.5 },
        createdBy: userId,
        lastModifiedBy: userId,
      });

      const request = new Request(
        `http://localhost:3000/api/workflows/${workflow._id.toString()}`
      );

      const response = await GET(request as any, {
        params: Promise.resolve({ id: workflow._id.toString() }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.workflow.viewport).toEqual({ x: -500, y: -500, zoom: 0.5 });
    });
  });
});
