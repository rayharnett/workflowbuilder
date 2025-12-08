import { describe, it, expect, beforeEach } from 'vitest';
import { validateWorkflow, ValidationError } from '@/lib/utils/workflowValidation';
import { IWorkflowNode, IWorkflowEdge } from '@/lib/models/Workflow';
import { ComponentDefinition } from '@/lib/schemas/componentSchema';

describe('Workflow Validation', () => {
  let componentMap: Map<string, ComponentDefinition>;

  beforeEach(() => {
    // Set up sample component definitions
    componentMap = new Map();
    
    componentMap.set('llm-prompt', {
      id: 'llm-prompt',
      name: 'LLM Prompt',
      category: 'llm',
      description: 'Send a prompt to LLM',
      inputs: [],
      outputs: [],
      properties: [
        {
          id: 'prompt',
          label: 'Prompt',
          type: 'textarea',
          required: true,
        },
        {
          id: 'model',
          label: 'Model',
          type: 'select',
          required: true,
        },
      ],
    });

    componentMap.set('data-fetch', {
      id: 'data-fetch',
      name: 'Fetch Data',
      category: 'data',
      description: 'Fetch data from API',
      inputs: [],
      outputs: [],
      properties: [
        {
          id: 'url',
          label: 'URL',
          type: 'text',
          required: true,
        },
      ],
    });
  });

  describe('Required Properties Validation', () => {
    it('should pass when all required properties are populated', () => {
      const nodes: IWorkflowNode[] = [
        {
          id: 'node-1',
          type: 'llm-prompt',
          position: { x: 0, y: 0 },
          data: {
            label: 'Test Node',
            properties: {
              prompt: 'Test prompt',
              model: 'gpt-4',
            },
          },
        },
      ];

      const edges: IWorkflowEdge[] = [];

      const result = validateWorkflow(nodes, edges, componentMap);
      
      const propertyErrors = result.errors.filter(e => e.type === 'missing_property');
      expect(propertyErrors.length).toBe(0);
    });

    it('should detect missing required properties', () => {
      const nodes: IWorkflowNode[] = [
        {
          id: 'node-1',
          type: 'llm-prompt',
          position: { x: 0, y: 0 },
          data: {
            label: 'Test Node',
            properties: {
              model: 'gpt-4',
              // prompt is missing
            },
          },
        },
      ];

      const edges: IWorkflowEdge[] = [];

      const result = validateWorkflow(nodes, edges, componentMap);
      
      expect(result.isValid).toBe(false);
      const propertyErrors = result.errors.filter(e => e.type === 'missing_property');
      expect(propertyErrors.length).toBe(1);
      expect(propertyErrors[0].propertyId).toBe('prompt');
      expect(propertyErrors[0].nodeId).toBe('node-1');
    });

    it('should detect empty string as missing required property', () => {
      const nodes: IWorkflowNode[] = [
        {
          id: 'node-1',
          type: 'data-fetch',
          position: { x: 0, y: 0 },
          data: {
            label: 'Test Node',
            properties: {
              url: '', // empty string
            },
          },
        },
      ];

      const edges: IWorkflowEdge[] = [];

      const result = validateWorkflow(nodes, edges, componentMap);
      
      expect(result.isValid).toBe(false);
      const propertyErrors = result.errors.filter(e => e.type === 'missing_property');
      expect(propertyErrors.length).toBe(1);
    });
  });

  describe('Disconnected Nodes Detection', () => {
    it('should detect disconnected nodes', () => {
      const nodes: IWorkflowNode[] = [
        {
          id: 'node-1',
          type: 'llm-prompt',
          position: { x: 0, y: 0 },
          data: {
            label: 'Node 1',
            properties: { prompt: 'test', model: 'gpt-4' },
          },
        },
        {
          id: 'node-2',
          type: 'data-fetch',
          position: { x: 100, y: 0 },
          data: {
            label: 'Node 2',
            properties: { url: 'http://test.com' },
          },
        },
      ];

      const edges: IWorkflowEdge[] = [];

      const result = validateWorkflow(nodes, edges, componentMap);
      
      expect(result.isValid).toBe(false);
      const disconnectedErrors = result.errors.filter(e => e.type === 'disconnected_node');
      expect(disconnectedErrors.length).toBe(2);
    });

    it('should not flag connected nodes as disconnected', () => {
      const nodes: IWorkflowNode[] = [
        {
          id: 'node-1',
          type: 'llm-prompt',
          position: { x: 0, y: 0 },
          data: {
            label: 'Node 1',
            properties: { prompt: 'test', model: 'gpt-4' },
          },
        },
        {
          id: 'node-2',
          type: 'data-fetch',
          position: { x: 100, y: 0 },
          data: {
            label: 'Node 2',
            properties: { url: 'http://test.com' },
          },
        },
      ];

      const edges: IWorkflowEdge[] = [
        {
          id: 'edge-1',
          source: 'node-1',
          target: 'node-2',
        },
      ];

      const result = validateWorkflow(nodes, edges, componentMap);
      
      const disconnectedErrors = result.errors.filter(e => e.type === 'disconnected_node');
      expect(disconnectedErrors.length).toBe(0);
    });

    it('should allow start/end nodes to be disconnected', () => {
      const nodes: IWorkflowNode[] = [
        {
          id: 'node-1',
          type: 'start',
          position: { x: 0, y: 0 },
          data: {
            label: 'Start',
            properties: {},
          },
        },
        {
          id: 'node-2',
          type: 'end',
          position: { x: 100, y: 0 },
          data: {
            label: 'End',
            properties: {},
          },
        },
      ];

      const edges: IWorkflowEdge[] = [];

      const result = validateWorkflow(nodes, edges, componentMap);
      
      const disconnectedErrors = result.errors.filter(e => e.type === 'disconnected_node');
      expect(disconnectedErrors.length).toBe(0);
    });
  });

  describe('Circular Dependency Detection', () => {
    it('should detect simple circular dependency', () => {
      const nodes: IWorkflowNode[] = [
        {
          id: 'node-1',
          type: 'llm-prompt',
          position: { x: 0, y: 0 },
          data: {
            label: 'Node 1',
            properties: { prompt: 'test', model: 'gpt-4' },
          },
        },
        {
          id: 'node-2',
          type: 'data-fetch',
          position: { x: 100, y: 0 },
          data: {
            label: 'Node 2',
            properties: { url: 'http://test.com' },
          },
        },
      ];

      const edges: IWorkflowEdge[] = [
        {
          id: 'edge-1',
          source: 'node-1',
          target: 'node-2',
        },
        {
          id: 'edge-2',
          source: 'node-2',
          target: 'node-1', // Creates cycle
        },
      ];

      const result = validateWorkflow(nodes, edges, componentMap);
      
      expect(result.isValid).toBe(false);
      const circularErrors = result.errors.filter(e => e.type === 'circular_dependency');
      expect(circularErrors.length).toBeGreaterThan(0);
    });

    it('should detect complex circular dependency', () => {
      const nodes: IWorkflowNode[] = [
        {
          id: 'node-1',
          type: 'llm-prompt',
          position: { x: 0, y: 0 },
          data: {
            label: 'Node 1',
            properties: { prompt: 'test', model: 'gpt-4' },
          },
        },
        {
          id: 'node-2',
          type: 'data-fetch',
          position: { x: 100, y: 0 },
          data: {
            label: 'Node 2',
            properties: { url: 'http://test.com' },
          },
        },
        {
          id: 'node-3',
          type: 'llm-prompt',
          position: { x: 200, y: 0 },
          data: {
            label: 'Node 3',
            properties: { prompt: 'test', model: 'gpt-4' },
          },
        },
      ];

      const edges: IWorkflowEdge[] = [
        {
          id: 'edge-1',
          source: 'node-1',
          target: 'node-2',
        },
        {
          id: 'edge-2',
          source: 'node-2',
          target: 'node-3',
        },
        {
          id: 'edge-3',
          source: 'node-3',
          target: 'node-1', // Creates cycle through 3 nodes
        },
      ];

      const result = validateWorkflow(nodes, edges, componentMap);
      
      expect(result.isValid).toBe(false);
      const circularErrors = result.errors.filter(e => e.type === 'circular_dependency');
      expect(circularErrors.length).toBeGreaterThan(0);
    });

    it('should not flag acyclic graphs as circular', () => {
      const nodes: IWorkflowNode[] = [
        {
          id: 'node-1',
          type: 'llm-prompt',
          position: { x: 0, y: 0 },
          data: {
            label: 'Node 1',
            properties: { prompt: 'test', model: 'gpt-4' },
          },
        },
        {
          id: 'node-2',
          type: 'data-fetch',
          position: { x: 100, y: 0 },
          data: {
            label: 'Node 2',
            properties: { url: 'http://test.com' },
          },
        },
        {
          id: 'node-3',
          type: 'llm-prompt',
          position: { x: 200, y: 0 },
          data: {
            label: 'Node 3',
            properties: { prompt: 'test', model: 'gpt-4' },
          },
        },
      ];

      const edges: IWorkflowEdge[] = [
        {
          id: 'edge-1',
          source: 'node-1',
          target: 'node-2',
        },
        {
          id: 'edge-2',
          source: 'node-2',
          target: 'node-3',
        },
      ];

      const result = validateWorkflow(nodes, edges, componentMap);
      
      const circularErrors = result.errors.filter(e => e.type === 'circular_dependency');
      expect(circularErrors.length).toBe(0);
    });
  });

  describe('Complete Validation', () => {
    it('should return valid for a correct workflow', () => {
      const nodes: IWorkflowNode[] = [
        {
          id: 'node-1',
          type: 'llm-prompt',
          position: { x: 0, y: 0 },
          data: {
            label: 'Node 1',
            properties: { prompt: 'test', model: 'gpt-4' },
          },
        },
        {
          id: 'node-2',
          type: 'data-fetch',
          position: { x: 100, y: 0 },
          data: {
            label: 'Node 2',
            properties: { url: 'http://test.com' },
          },
        },
      ];

      const edges: IWorkflowEdge[] = [
        {
          id: 'edge-1',
          source: 'node-1',
          target: 'node-2',
        },
      ];

      const result = validateWorkflow(nodes, edges, componentMap);
      
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should return multiple errors for invalid workflow', () => {
      const nodes: IWorkflowNode[] = [
        {
          id: 'node-1',
          type: 'llm-prompt',
          position: { x: 0, y: 0 },
          data: {
            label: 'Node 1',
            properties: {
              // missing required properties
            },
          },
        },
        {
          id: 'node-2',
          type: 'data-fetch',
          position: { x: 100, y: 0 },
          data: {
            label: 'Node 2',
            properties: {
              url: '', // empty required property
            },
          },
        },
      ];

      const edges: IWorkflowEdge[] = [
        // No edges - nodes are disconnected
      ];

      const result = validateWorkflow(nodes, edges, componentMap);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      
      // Should have property errors and disconnected node errors
      const propertyErrors = result.errors.filter(e => e.type === 'missing_property');
      const disconnectedErrors = result.errors.filter(e => e.type === 'disconnected_node');
      
      expect(propertyErrors.length).toBeGreaterThan(0);
      expect(disconnectedErrors.length).toBeGreaterThan(0);
    });
  });
});
