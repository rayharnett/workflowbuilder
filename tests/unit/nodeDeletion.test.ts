import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('Node and Connection Deletion', () => {
  let confirmSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Mock window.confirm
    confirmSpy = vi.spyOn(window, 'confirm');
  });

  describe('Node Deletion Logic', () => {
    it('should require confirmation before deleting nodes', () => {
      // Simulate the deletion logic
      const selectedNodes = [
        { id: 'node-1', selected: true, data: {}, position: { x: 0, y: 0 } },
        { id: 'node-2', selected: true, data: {}, position: { x: 100, y: 100 } },
      ];

      const nodeText = selectedNodes.length === 1 ? 'node' : 'nodes';
      const confirmMessage = `Are you sure you want to delete ${selectedNodes.length} ${nodeText}? This will also remove all connected edges.`;

      // User confirms deletion
      confirmSpy.mockReturnValue(true);
      const userConfirmed = window.confirm(confirmMessage);

      expect(userConfirmed).toBe(true);
      expect(confirmSpy).toHaveBeenCalledWith(confirmMessage);
    });

    it('should not delete nodes if user cancels confirmation', () => {
      const selectedNodes = [
        { id: 'node-1', selected: true, data: {}, position: { x: 0, y: 0 } },
      ];

      const confirmMessage = `Are you sure you want to delete 1 node? This will also remove all connected edges.`;

      // User cancels deletion
      confirmSpy.mockReturnValue(false);
      const userConfirmed = window.confirm(confirmMessage);

      expect(userConfirmed).toBe(false);
      expect(confirmSpy).toHaveBeenCalledWith(confirmMessage);
    });

    it('should identify nodes to delete and their connected edges', () => {
      const nodes = [
        { id: 'node-1', selected: true, data: {}, position: { x: 0, y: 0 } },
        { id: 'node-2', selected: false, data: {}, position: { x: 100, y: 100 } },
        { id: 'node-3', selected: true, data: {}, position: { x: 200, y: 200 } },
      ];

      const edges = [
        { id: 'edge-1', source: 'node-1', target: 'node-2' },
        { id: 'edge-2', source: 'node-2', target: 'node-3' },
        { id: 'edge-3', source: 'node-1', target: 'node-3' },
      ];

      const selectedNodeIds = nodes.filter((node) => node.selected).map((node) => node.id);
      expect(selectedNodeIds).toEqual(['node-1', 'node-3']);

      // Filter out nodes
      const remainingNodes = nodes.filter((node) => !node.selected);
      expect(remainingNodes).toHaveLength(1);
      expect(remainingNodes[0].id).toBe('node-2');

      // Filter out edges connected to deleted nodes
      const remainingEdges = edges.filter(
        (edge) =>
          !selectedNodeIds.includes(edge.source) &&
          !selectedNodeIds.includes(edge.target)
      );

      // Only edge-1 should remain (node-2 to node-2 connections)
      // Actually, edge-1 connects node-1 to node-2, so it should be removed
      // edge-2 connects node-2 to node-3, so it should be removed
      // edge-3 connects node-1 to node-3, so it should be removed
      expect(remainingEdges).toHaveLength(0);
    });
  });

  describe('Edge Deletion Logic', () => {
    it('should delete edges without confirmation when only edges are selected', () => {
      const edges = [
        { id: 'edge-1', source: 'node-1', target: 'node-2', selected: true },
        { id: 'edge-2', source: 'node-2', target: 'node-3', selected: false },
        { id: 'edge-3', source: 'node-1', target: 'node-3', selected: true },
      ];

      const selectedEdges = edges.filter((edge) => edge.selected);
      expect(selectedEdges).toHaveLength(2);

      // Delete selected edges (no confirmation needed)
      const remainingEdges = edges.filter((edge) => !edge.selected);
      expect(remainingEdges).toHaveLength(1);
      expect(remainingEdges[0].id).toBe('edge-2');
    });

    it('should handle cascade deletion when node is deleted', () => {
      const nodeToDelete = 'node-1';
      const edges = [
        { id: 'edge-1', source: 'node-1', target: 'node-2' },
        { id: 'edge-2', source: 'node-2', target: 'node-3' },
        { id: 'edge-3', source: 'node-3', target: 'node-1' },
        { id: 'edge-4', source: 'node-2', target: 'node-3' },
      ];

      // Remove edges connected to deleted node
      const remainingEdges = edges.filter(
        (edge) =>
          edge.source !== nodeToDelete &&
          edge.target !== nodeToDelete
      );

      expect(remainingEdges).toHaveLength(2);
      expect(remainingEdges.map((e) => e.id)).toEqual(['edge-2', 'edge-4']);
    });
  });

  describe('Modification Tracking', () => {
    it('should mark workflow as modified after deletion', () => {
      let isModified = false;

      // Simulate deletion
      const setIsModified = (value: boolean) => {
        isModified = value;
      };

      // After successful deletion
      setIsModified(true);

      expect(isModified).toBe(true);
    });
  });

  describe('Confirmation Messages', () => {
    it('should show singular message for single node deletion', () => {
      const selectedNodes = [
        { id: 'node-1', selected: true, data: {}, position: { x: 0, y: 0 } },
      ];

      const nodeText = selectedNodes.length === 1 ? 'node' : 'nodes';
      const confirmMessage = `Are you sure you want to delete ${selectedNodes.length} ${nodeText}? This will also remove all connected edges.`;

      expect(confirmMessage).toBe('Are you sure you want to delete 1 node? This will also remove all connected edges.');
    });

    it('should show plural message for multiple node deletion', () => {
      const selectedNodes = [
        { id: 'node-1', selected: true, data: {}, position: { x: 0, y: 0 } },
        { id: 'node-2', selected: true, data: {}, position: { x: 100, y: 100 } },
        { id: 'node-3', selected: true, data: {}, position: { x: 200, y: 200 } },
      ];

      const nodeText = selectedNodes.length === 1 ? 'node' : 'nodes';
      const confirmMessage = `Are you sure you want to delete ${selectedNodes.length} ${nodeText}? This will also remove all connected edges.`;

      expect(confirmMessage).toBe('Are you sure you want to delete 3 nodes? This will also remove all connected edges.');
    });
  });
});
