import { describe, it, expect, beforeAll } from 'vitest';
import connectDB from '@/lib/mongodb';
import { Workflow, AuditLog, Team, Component } from '@/lib/models';
import mongoose from 'mongoose';

describe('Database Models', () => {
  beforeAll(async () => {
    await connectDB();
  });

  describe('Workflow Model', () => {
    it('should create a workflow with required fields', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'Test Workflow',
        teamId,
        createdBy: userId,
        lastModifiedBy: userId,
        status: 'draft',
        version: 1,
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
      });

      expect(workflow).toBeDefined();
      expect(workflow.name).toBe('Test Workflow');
      expect(workflow.status).toBe('draft');
      expect(workflow.version).toBe(1);
      expect(workflow.nodes).toEqual([]);
      expect(workflow.edges).toEqual([]);
    });

    it('should have default viewport values', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const workflow = await Workflow.create({
        name: 'Test Workflow',
        teamId,
        createdBy: userId,
        lastModifiedBy: userId,
      });

      expect(workflow.viewport.x).toBe(0);
      expect(workflow.viewport.y).toBe(0);
      expect(workflow.viewport.zoom).toBe(1);
    });
  });

  describe('AuditLog Model', () => {
    it('should create an audit log entry', async () => {
      const workflowId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const auditLog = await AuditLog.create({
        workflowId,
        workflowName: 'Test Workflow',
        action: 'created',
        userId,
        userName: 'Test User',
      });

      expect(auditLog).toBeDefined();
      expect(auditLog.action).toBe('created');
      expect(auditLog.workflowName).toBe('Test Workflow');
      expect(auditLog.userName).toBe('Test User');
      expect(auditLog.timestamp).toBeDefined();
    });
  });

  describe('Team Model', () => {
    it('should create a team with members', async () => {
      const userId = new mongoose.Types.ObjectId();

      const team = await Team.create({
        name: 'Test Team',
        members: [
          {
            userId,
            userName: 'Test User',
            email: 'test@example.com',
            role: 'member',
          },
        ],
      });

      expect(team).toBeDefined();
      expect(team.name).toBe('Test Team');
      expect(team.members).toHaveLength(1);
      expect(team.members[0].userName).toBe('Test User');
      expect(team.members[0].role).toBe('member');
    });
  });

  describe('Component Model', () => {
    it('should create a component definition', async () => {
      const component = await Component.create({
        id: 'test-component',
        name: 'Test Component',
        category: 'test',
        description: 'A test component',
        inputs: [
          {
            id: 'input1',
            label: 'Input 1',
            type: 'string',
            required: true,
          },
        ],
        outputs: [
          {
            id: 'output1',
            label: 'Output 1',
            type: 'string',
            required: false,
          },
        ],
        properties: [
          {
            id: 'prop1',
            label: 'Property 1',
            type: 'text',
            required: true,
          },
        ],
      });

      expect(component).toBeDefined();
      expect(component.id).toBe('test-component');
      expect(component.name).toBe('Test Component');
      expect(component.inputs).toHaveLength(1);
      expect(component.outputs).toHaveLength(1);
      expect(component.properties).toHaveLength(1);
    });
  });
});
