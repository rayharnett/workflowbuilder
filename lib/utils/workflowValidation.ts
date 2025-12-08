import { IWorkflowNode, IWorkflowEdge } from '@/lib/models/Workflow';
import { ComponentDefinition } from '@/lib/schemas/componentSchema';

export interface ValidationError {
  type: 'missing_property' | 'disconnected_node' | 'circular_dependency';
  nodeId?: string;
  nodeLabel?: string;
  message: string;
  propertyId?: string;
  propertyLabel?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

/**
 * Validates a workflow structure
 * Checks for:
 * - Required properties on all nodes
 * - Disconnected nodes (excluding start/end types)
 * - Circular dependencies using graph traversal
 */
export function validateWorkflow(
  nodes: IWorkflowNode[],
  edges: IWorkflowEdge[],
  componentDefinitions: Map<string, ComponentDefinition>
): ValidationResult {
  const errors: ValidationError[] = [];

  // 1. Check for required properties on all nodes
  const propertyErrors = validateRequiredProperties(nodes, componentDefinitions);
  errors.push(...propertyErrors);

  // 2. Detect disconnected nodes (excluding start/end types)
  const disconnectedErrors = detectDisconnectedNodes(nodes, edges);
  errors.push(...disconnectedErrors);

  // 3. Detect circular dependencies
  const circularErrors = detectCircularDependencies(nodes, edges);
  errors.push(...circularErrors);

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validates that all required properties are populated on nodes
 */
function validateRequiredProperties(
  nodes: IWorkflowNode[],
  componentDefinitions: Map<string, ComponentDefinition>
): ValidationError[] {
  const errors: ValidationError[] = [];

  for (const node of nodes) {
    const componentType = (node.data as any).componentType || node.type;
    const componentDef = componentDefinitions.get(componentType);

    if (!componentDef) {
      // Component definition not found - skip validation for this node
      continue;
    }

    // Check each property definition
    for (const propDef of componentDef.properties) {
      if (propDef.required) {
        const propValue = node.data.properties?.[propDef.id];

        // Check if property is missing or empty
        const isEmpty =
          propValue === undefined ||
          propValue === null ||
          propValue === '' ||
          (Array.isArray(propValue) && propValue.length === 0) ||
          (typeof propValue === 'object' && Object.keys(propValue).length === 0);

        if (isEmpty) {
          errors.push({
            type: 'missing_property',
            nodeId: node.id,
            nodeLabel: node.data.label,
            propertyId: propDef.id,
            propertyLabel: propDef.label,
            message: `Node "${node.data.label}" is missing required property "${propDef.label}"`,
          });
        }
      }
    }
  }

  return errors;
}

/**
 * Detects disconnected nodes (nodes with no incoming or outgoing connections)
 * Excludes nodes with types that are designated as start or end nodes
 */
function detectDisconnectedNodes(
  nodes: IWorkflowNode[],
  edges: IWorkflowEdge[]
): ValidationError[] {
  const errors: ValidationError[] = [];

  // Types that are allowed to be disconnected (start/end nodes)
  const allowedDisconnectedTypes = ['start', 'end', 'trigger', 'output'];

  for (const node of nodes) {
    const componentType = (node.data as any).componentType || node.type;

    // Skip if this is a start/end type node
    if (allowedDisconnectedTypes.includes(componentType)) {
      continue;
    }

    // Check if node has any connections
    const hasIncomingConnection = edges.some((edge) => edge.target === node.id);
    const hasOutgoingConnection = edges.some((edge) => edge.source === node.id);

    if (!hasIncomingConnection && !hasOutgoingConnection) {
      errors.push({
        type: 'disconnected_node',
        nodeId: node.id,
        nodeLabel: node.data.label,
        message: `Node "${node.data.label}" is not connected to any other nodes`,
      });
    }
  }

  return errors;
}

/**
 * Detects circular dependencies in the workflow graph
 * Uses depth-first search to detect cycles
 */
function detectCircularDependencies(
  nodes: IWorkflowNode[],
  edges: IWorkflowEdge[]
): ValidationError[] {
  const errors: ValidationError[] = [];

  // Build adjacency list for the graph
  const adjacencyList = new Map<string, string[]>();
  const nodeMap = new Map<string, IWorkflowNode>();

  // Initialize adjacency list and node map
  for (const node of nodes) {
    adjacencyList.set(node.id, []);
    nodeMap.set(node.id, node);
  }

  // Populate adjacency list with edges
  for (const edge of edges) {
    const neighbors = adjacencyList.get(edge.source) || [];
    neighbors.push(edge.target);
    adjacencyList.set(edge.source, neighbors);
  }

  // Track visited nodes and nodes in current path
  const visited = new Set<string>();
  const inPath = new Set<string>();
  const cycleNodes = new Set<string>();

  // DFS function to detect cycles
  function dfs(nodeId: string): boolean {
    if (inPath.has(nodeId)) {
      // Found a cycle - mark this node as part of a cycle
      cycleNodes.add(nodeId);
      return true;
    }

    if (visited.has(nodeId)) {
      return false;
    }

    visited.add(nodeId);
    inPath.add(nodeId);

    const neighbors = adjacencyList.get(nodeId) || [];
    for (const neighbor of neighbors) {
      if (dfs(neighbor)) {
        // Propagate cycle detection
        cycleNodes.add(nodeId);
      }
    }

    inPath.delete(nodeId);
    return false;
  }

  // Run DFS from each unvisited node
  for (const node of nodes) {
    if (!visited.has(node.id)) {
      dfs(node.id);
    }
  }

  // Create error messages for nodes involved in cycles
  if (cycleNodes.size > 0) {
    const cycleNodeLabels = Array.from(cycleNodes)
      .map((nodeId) => {
        const node = nodeMap.get(nodeId);
        return node ? `"${node.data.label}"` : nodeId;
      })
      .join(', ');

    errors.push({
      type: 'circular_dependency',
      message: `Circular dependency detected involving nodes: ${cycleNodeLabels}`,
    });
  }

  return errors;
}
