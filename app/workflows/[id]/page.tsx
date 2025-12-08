'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Panel,
  Viewport,
  ReactFlowProvider,
  useReactFlow,
  EdgeProps,
  getBezierPath,
  EdgeLabelRenderer,
  BaseEdge,
  ConnectionLineType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { ComponentPalette } from '@/ui-components/ComponentPalette';
import { PropertiesPanel } from '@/ui-components/PropertiesPanel';
import WorkflowNode from '@/ui-components/WorkflowNode';
import { ComponentDefinition } from '@/lib/schemas/componentSchema';
import { useWorkflowHistory } from '@/lib/hooks/useWorkflowHistory';

interface WorkflowData {
  _id: string;
  name: string;
  description?: string;
  status: string;
  nodes: Node[];
  edges: Edge[];
  viewport: Viewport;
}

// Custom edge component with delete button
function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  selected,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          strokeWidth: selected ? 3.5 : 2.5,
          stroke: selected ? '#3B82F6' : '#94A3B8',
          strokeLinecap: 'round',
        }}
      />
      {selected && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
            }}
            className="nodrag nopan"
          >
            <button
              className="bg-red-500 hover:bg-red-600 text-white rounded-full w-7 h-7 flex items-center justify-center shadow-lg hover:shadow-xl transition-all font-bold text-lg"
              onClick={(event) => {
                event.stopPropagation();
                // The edge deletion will be handled by the parent component
                const deleteEvent = new CustomEvent('deleteEdge', { detail: { edgeId: id } });
                window.dispatchEvent(deleteEvent);
              }}
              title="Delete connection"
            >
              ×
            </button>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

// Node types configuration
const nodeTypes = {
  default: WorkflowNode,
};

// Edge types configuration
const edgeTypes = {
  default: CustomEdge,
};

function WorkflowEditor() {
  const params = useParams();
  const router = useRouter();
  const workflowId = params.id as string;
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();

  const [workflow, setWorkflow] = useState<WorkflowData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [isModified, setIsModified] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [validating, setValidating] = useState(false);
  const [validationErrors, setValidationErrors] = useState<any[]>([]);
  const [showValidationPanel, setShowValidationPanel] = useState(false);
  const [isValid, setIsValid] = useState(false);
  const [showRecoveryDialog, setShowRecoveryDialog] = useState(false);
  const [autoSaveData, setAutoSaveData] = useState<any>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, zoom: 1 });

  // History management for undo/redo
  const {
    canUndo,
    canRedo,
    undo,
    redo,
    recordState,
    clearHistory,
  } = useWorkflowHistory({
    nodes: [],
    edges: [],
    viewport: { x: 0, y: 0, zoom: 1 },
  });

  // Record state changes for undo/redo
  const recordCurrentState = useCallback(() => {
    recordState({
      nodes,
      edges,
      viewport,
    });
  }, [nodes, edges, viewport, recordState]);

  // Wrap onNodesChange to detect modifications
  const handleNodesChange = useCallback(
    (changes: any[]) => {
      // Check if any change is a position change (node movement)
      const hasPositionChange = changes.some(
        (change) => change.type === 'position' && change.dragging === false
      );

      if (hasPositionChange) {
        setIsModified(true);
        setIsValid(false); // Invalidate validation on changes
        // Record state after node movement completes
        setTimeout(() => recordCurrentState(), 0);
      }

      onNodesChange(changes);
    },
    [onNodesChange, recordCurrentState]
  );

  // Fetch workflow data
  useEffect(() => {
    const fetchWorkflow = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/workflows/${workflowId}`);

        if (!response.ok) {
          throw new Error('Failed to fetch workflow');
        }

        const data = await response.json();
        const workflowData = data.workflow;

        setWorkflow(workflowData);
        const loadedNodes = workflowData.nodes || [];
        const loadedEdges = workflowData.edges || [];
        const loadedViewport = workflowData.viewport || { x: 0, y: 0, zoom: 1 };
        
        // Enrich nodes with fresh component definitions from the catalog
        // This ensures colors and other component properties are up-to-date
        const enrichedNodes = await Promise.all(
          loadedNodes.map(async (node: Node) => {
            if (node.data.componentType) {
              try {
                // Fetch the latest component definition
                const componentResponse = await fetch(`/api/components/${node.data.componentType}`);
                if (componentResponse.ok) {
                  const componentData = await componentResponse.json();
                  return {
                    ...node,
                    data: {
                      ...node.data,
                      componentDefinition: componentData.data,
                    },
                  };
                }
              } catch (err) {
                console.warn(`Failed to enrich component definition for ${node.data.componentType}:`, err);
              }
            }
            return node;
          })
        );
        
        setNodes(enrichedNodes);
        setEdges(loadedEdges);
        setViewport(loadedViewport);
        
        // Initialize history with loaded state
        clearHistory({
          nodes: enrichedNodes,
          edges: loadedEdges,
          viewport: loadedViewport,
        });
        
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
        console.error('Error fetching workflow:', err);
      } finally {
        setLoading(false);
      }
    };

    if (workflowId) {
      fetchWorkflow();
    }
  }, [workflowId, clearHistory]);

  // Handle node selection
  const onNodeClick = useCallback((_event: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
  }, []);

  // Handle pane click (deselect)
  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, []);

  // Handle node update from properties panel
  const handleNodeUpdate = useCallback((nodeId: string, data: any) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === nodeId) {
          return { ...node, data };
        }
        return node;
      })
    );
    setIsModified(true);
    setIsValid(false); // Invalidate validation on changes
    // Record state after property update
    setTimeout(() => recordCurrentState(), 0);
  }, [setNodes, recordCurrentState]);

  // Handle undo action
  const handleUndo = useCallback(() => {
    if (!canUndo) return;
    
    const previousState: { nodes: Node[]; edges: Edge[]; viewport: Viewport } | null = undo();
    if (previousState) {
      setNodes(previousState.nodes);
      setEdges(previousState.edges);
      setViewport(previousState.viewport);
      setIsModified(true);
      setIsValid(false);
    }
  }, [undo, canUndo, setNodes, setEdges]);

  // Handle redo action
  const handleRedo = useCallback(() => {
    if (!canRedo) return;
    
    const nextState: { nodes: Node[]; edges: Edge[]; viewport: Viewport } | null = redo();
    if (nextState) {
      setNodes(nextState.nodes);
      setEdges(nextState.edges);
      setViewport(nextState.viewport);
      setIsModified(true);
      setIsValid(false);
    }
  }, [redo, canRedo, setNodes, setEdges]);

  // Validate connection before creating
  const isValidConnection = useCallback(
    (connection: Connection) => {
      // Prevent self-connections
      if (connection.source === connection.target) {
        return false;
      }

      // Check if connection already exists
      const existingConnection = edges.find(
        (edge) =>
          edge.source === connection.source &&
          edge.target === connection.target &&
          edge.sourceHandle === connection.sourceHandle &&
          edge.targetHandle === connection.targetHandle
      );

      if (existingConnection) {
        return false;
      }

      return true;
    },
    [edges]
  );

  // Handle connection creation
  const onConnect = useCallback(
    (connection: Connection) => {
      if (isValidConnection(connection)) {
        setEdges((eds) => addEdge(connection, eds));
        setIsModified(true);
        setIsValid(false); // Invalidate validation on changes
        // Record state after connection creation
        setTimeout(() => recordCurrentState(), 0);
      }
    },
    [setEdges, isValidConnection, recordCurrentState]
  );

  // Handle edge deletion
  useEffect(() => {
    const handleDeleteEdge = (event: Event) => {
      const customEvent = event as CustomEvent<{ edgeId: string }>;
      const edgeId = customEvent.detail.edgeId;
      setEdges((eds) => eds.filter((edge) => edge.id !== edgeId));
      setIsModified(true);
      setIsValid(false); // Invalidate validation on changes
      // Record state after edge deletion
      setTimeout(() => recordCurrentState(), 0);
    };

    window.addEventListener('deleteEdge', handleDeleteEdge);
    return () => {
      window.removeEventListener('deleteEdge', handleDeleteEdge);
    };
  }, [setEdges, recordCurrentState]);

  // Handle keyboard shortcuts for deletion and undo/redo
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Check if user is typing in an input field
      const target = event.target as HTMLElement;
      const isTyping = target.tagName === 'INPUT' || 
                       target.tagName === 'TEXTAREA' || 
                       target.isContentEditable;

      // Handle undo (Ctrl+Z or Cmd+Z)
      if ((event.ctrlKey || event.metaKey) && event.key === 'z' && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
        return;
      }

      // Handle redo (Ctrl+Y or Cmd+Shift+Z)
      if (
        ((event.ctrlKey || event.metaKey) && event.key === 'y') ||
        ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'z')
      ) {
        event.preventDefault();
        handleRedo();
        return;
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        // Don't handle delete/backspace if user is typing in an input field
        if (isTyping) {
          return;
        }
        
        // Prevent default behavior (e.g., browser back navigation)
        event.preventDefault();
        
        // Check if there are selected edges
        const selectedEdges = edges.filter((edge) => edge.selected);
        
        // Check if there are selected nodes
        const selectedNodes = nodes.filter((node) => node.selected);
        
        // If there are selected edges but no selected nodes, delete edges without confirmation
        if (selectedEdges.length > 0 && selectedNodes.length === 0) {
          setEdges((eds) => eds.filter((edge) => !edge.selected));
          setIsModified(true);
          setIsValid(false); // Invalidate validation on changes
          // Record state after edge deletion
          setTimeout(() => recordCurrentState(), 0);
          return;
        }
        
        // If there are selected nodes, show confirmation dialog
        if (selectedNodes.length > 0) {
          const nodeText = selectedNodes.length === 1 ? 'node' : 'nodes';
          const confirmMessage = `Are you sure you want to delete ${selectedNodes.length} ${nodeText}? This will also remove all connected edges.`;
          
          if (window.confirm(confirmMessage)) {
            const selectedNodeIds = selectedNodes.map((node) => node.id);
            
            // Remove selected nodes
            setNodes((nds) => nds.filter((node) => !node.selected));
            
            // Remove edges connected to deleted nodes
            setEdges((eds) =>
              eds.filter(
                (edge) =>
                  !selectedNodeIds.includes(edge.source) &&
                  !selectedNodeIds.includes(edge.target)
              )
            );
            
            // Clear selected node in properties panel if it was deleted
            if (selectedNode && selectedNodeIds.includes(selectedNode.id)) {
              setSelectedNode(null);
            }
            
            setIsModified(true);
            setIsValid(false); // Invalidate validation on changes
            // Record state after node deletion
            setTimeout(() => recordCurrentState(), 0);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [edges, nodes, setEdges, setNodes, selectedNode, handleUndo, handleRedo, recordCurrentState]);

  // Handle viewport changes
  const onMoveEnd = useCallback((_event: any, viewport: Viewport) => {
    setViewport(viewport);
  }, []);

  // Handle drag over canvas
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setIsDraggingOver(true);
  }, []);

  // Handle drag leave canvas
  const onDragLeave = useCallback((event: React.DragEvent) => {
    // Only set to false if we're leaving the canvas entirely
    if (event.currentTarget === event.target) {
      setIsDraggingOver(false);
    }
  }, []);

  // Handle drop on canvas
  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setIsDraggingOver(false);

      // Get the component data from the drag event
      const data = event.dataTransfer.getData('application/reactflow');
      if (!data) {
        return;
      }

      try {
        const { type, componentData } = JSON.parse(data) as {
          type: string;
          componentData: ComponentDefinition;
        };

        // Convert screen coordinates to flow coordinates
        const position = screenToFlowPosition({
          x: event.clientX,
          y: event.clientY,
        });

        // Generate default property values from component definition
        const defaultProperties: Record<string, any> = {};
        componentData.properties.forEach((prop) => {
          if (prop.defaultValue !== undefined) {
            defaultProperties[prop.id] = prop.defaultValue;
          } else {
            // Set sensible defaults based on type
            switch (prop.type) {
              case 'text':
              case 'textarea':
                defaultProperties[prop.id] = '';
                break;
              case 'number':
                defaultProperties[prop.id] = 0;
                break;
              case 'boolean':
                defaultProperties[prop.id] = false;
                break;
              case 'select':
                defaultProperties[prop.id] = prop.validation?.options?.[0]?.value || '';
                break;
              case 'multiselect':
                defaultProperties[prop.id] = [];
                break;
              case 'json':
                defaultProperties[prop.id] = {};
                break;
            }
          }
        });

        // Create new node
        const newNode: Node = {
          id: `${type}-${Date.now()}`,
          type: 'default',
          position,
          data: {
            label: componentData.name,
            componentType: type,
            properties: defaultProperties,
            componentDefinition: componentData,
          },
        };

        // Add node to canvas
        setNodes((nds) => nds.concat(newNode));
        setIsModified(true);
        setIsValid(false); // Invalidate validation on changes
        // Record state after node creation
        setTimeout(() => recordCurrentState(), 0);
      } catch (err) {
        console.error('Error parsing drop data:', err);
      }
    },
    [screenToFlowPosition, setNodes, recordCurrentState]
  );

  // Get auto-save key for localStorage
  const getAutoSaveKey = useCallback(() => {
    return `workflow-autosave-${workflowId}`;
  }, [workflowId]);

  // Serialize workflow state to JSON
  const serializeWorkflow = useCallback(() => {
    return {
      nodes: nodes.map(node => ({
        id: node.id,
        type: node.type,
        position: {
          x: node.position.x,
          y: node.position.y,
        },
        data: {
          label: node.data.label,
          componentType: node.data.componentType,
          properties: node.data.properties,
          componentDefinition: node.data.componentDefinition,
        },
      })),
      edges: edges.map(edge => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle,
        targetHandle: edge.targetHandle,
        type: edge.type,
      })),
      viewport: {
        x: viewport.x,
        y: viewport.y,
        zoom: viewport.zoom,
      },
    };
  }, [nodes, edges, viewport]);

  // Save to localStorage for auto-save
  const saveToLocalStorage = useCallback(() => {
    if (typeof window === 'undefined') return;
    
    try {
      const serializedWorkflow = serializeWorkflow();
      const autoSaveData = {
        ...serializedWorkflow,
        timestamp: new Date().toISOString(),
        workflowName: workflow?.name,
      };
      localStorage.setItem(getAutoSaveKey(), JSON.stringify(autoSaveData));
    } catch (err) {
      console.error('Error saving to localStorage:', err);
    }
  }, [serializeWorkflow, getAutoSaveKey, workflow?.name]);

  // Clear auto-save data from localStorage
  const clearAutoSave = useCallback(() => {
    if (typeof window === 'undefined') return;
    
    try {
      localStorage.removeItem(getAutoSaveKey());
    } catch (err) {
      console.error('Error clearing auto-save data:', err);
    }
  }, [getAutoSaveKey]);

  // Check for auto-save data on load
  useEffect(() => {
    if (typeof window === 'undefined' || !workflowId) return;

    try {
      const autoSaveKey = getAutoSaveKey();
      const savedData = localStorage.getItem(autoSaveKey);
      
      if (savedData) {
        const parsedData = JSON.parse(savedData);
        setAutoSaveData(parsedData);
        setShowRecoveryDialog(true);
      }
    } catch (err) {
      console.error('Error checking for auto-save data:', err);
    }
  }, [workflowId, getAutoSaveKey]);

  // Auto-save timer (30 seconds)
  useEffect(() => {
    if (!isModified || !workflow) return;

    const autoSaveTimer = setInterval(() => {
      saveToLocalStorage();
    }, 30000); // 30 seconds

    return () => {
      clearInterval(autoSaveTimer);
    };
  }, [isModified, workflow, saveToLocalStorage]);

  // Recover from auto-save
  const handleRecoverFromAutoSave = useCallback(() => {
    if (!autoSaveData) return;

    try {
      setNodes(autoSaveData.nodes || []);
      setEdges(autoSaveData.edges || []);
      setViewport(autoSaveData.viewport || { x: 0, y: 0, zoom: 1 });
      
      // Initialize history with recovered state
      clearHistory({
        nodes: autoSaveData.nodes || [],
        edges: autoSaveData.edges || [],
        viewport: autoSaveData.viewport || { x: 0, y: 0, zoom: 1 },
      });
      
      setIsModified(true);
      setShowRecoveryDialog(false);
      
      // Show success message
      alert('Workflow recovered from auto-save successfully!');
    } catch (err) {
      console.error('Error recovering from auto-save:', err);
      alert('Failed to recover workflow from auto-save.');
    }
  }, [autoSaveData, setNodes, setEdges, clearHistory]);

  // Discard auto-save
  const handleDiscardAutoSave = useCallback(() => {
    clearAutoSave();
    setShowRecoveryDialog(false);
    setAutoSaveData(null);
  }, [clearAutoSave]);

  // Save workflow
  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      setSaveSuccess(false);

      // Serialize the workflow state
      const serializedWorkflow = serializeWorkflow();

      const response = await fetch(`/api/workflows/${workflowId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(serializedWorkflow),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to save workflow');
      }

      // Update workflow state with saved data
      if (data.workflow) {
        setWorkflow(data.workflow);
      }

      setIsModified(false);
      setSaveSuccess(true);
      
      // Clear auto-save data after successful save
      clearAutoSave();

      // Clear success message after 3 seconds
      setTimeout(() => {
        setSaveSuccess(false);
      }, 3000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save workflow';
      setError(errorMessage);
      console.error('Error saving workflow:', err);
    } finally {
      setSaving(false);
    }
  };

  // Validate workflow
  const handleValidate = async () => {
    try {
      setValidating(true);
      setError(null);

      const response = await fetch(`/api/workflows/${workflowId}/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to validate workflow');
      }

      const validation = data.validation;
      setValidationErrors(validation.errors || []);
      setIsValid(validation.isValid);
      setShowValidationPanel(true);

      if (validation.isValid) {
        alert('✓ Workflow validation passed! No errors found.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to validate workflow';
      setError(errorMessage);
      console.error('Error validating workflow:', err);
    } finally {
      setValidating(false);
    }
  };

  // Submit workflow for approval
  const handleSubmit = async () => {
    try {
      // Check if there are unsaved changes
      if (isModified) {
        const confirmSave = window.confirm(
          'You have unsaved changes. Would you like to save before submitting for approval?'
        );
        
        if (confirmSave) {
          await handleSave();
        } else {
          return;
        }
      }

      // Validate workflow before submission
      if (!isValid) {
        const confirmSubmit = window.confirm(
          'This workflow has not been validated or has validation errors. Would you like to validate it first?'
        );

        if (confirmSubmit) {
          await handleValidate();
          return;
        }
      }

      // Confirm submission
      const confirmSubmit = window.confirm(
        'Are you sure you want to submit this workflow for approval? Once submitted, it will be reviewed by an approver.'
      );

      if (!confirmSubmit) {
        return;
      }

      setSubmitting(true);
      setError(null);

      const response = await fetch(`/api/workflows/${workflowId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit workflow for approval');
      }

      // Update workflow state with submitted data
      if (data.workflow) {
        setWorkflow(data.workflow);
      }

      // Show success message and redirect to workflow list
      alert('Workflow submitted for approval successfully!');
      router.push('/');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to submit workflow for approval';
      setError(errorMessage);
      console.error('Error submitting workflow:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // Export workflow as JSON
  const handleExport = async () => {
    try {
      setError(null);

      const response = await fetch(`/api/workflows/${workflowId}/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to export workflow');
      }

      // Create a blob from the workflow data
      const blob = new Blob([JSON.stringify(data.workflow, null, 2)], {
        type: 'application/json',
      });

      // Create a download link and trigger download
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = data.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      // Show success message
      alert('Workflow exported successfully!');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to export workflow';
      setError(errorMessage);
      console.error('Error exporting workflow:', err);
    }
  };

  // Handle workflow name editing
  const handleStartEditingName = () => {
    setEditedName(workflow?.name || '');
    setIsEditingName(true);
  };

  const handleCancelEditingName = () => {
    setIsEditingName(false);
    setEditedName('');
  };

  const handleSaveWorkflowName = async () => {
    if (!editedName.trim()) {
      alert('Workflow name cannot be empty');
      return;
    }

    if (editedName === workflow?.name) {
      setIsEditingName(false);
      return;
    }

    try {
      const response = await fetch(`/api/workflows/${workflowId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: editedName.trim(),
          nodes,
          edges,
          viewport,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update workflow name');
      }

      // Update workflow state
      if (data.workflow) {
        setWorkflow(data.workflow);
      }

      setIsEditingName(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update workflow name';
      setError(errorMessage);
      console.error('Error updating workflow name:', err);
    }
  };

  const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSaveWorkflowName();
    } else if (e.key === 'Escape') {
      handleCancelEditingName();
    }
  };

  // Fit all nodes to screen
  const handleFitToScreen = useCallback(() => {
    if (nodes.length === 0) {
      // If there are no nodes, just reset to default viewport
      fitView({ padding: 0.2, duration: 300 });
      return;
    }

    // Calculate bounding box of all nodes
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    nodes.forEach((node) => {
      const nodeWidth = 200; // Default node width
      const nodeHeight = 100; // Default node height

      minX = Math.min(minX, node.position.x);
      minY = Math.min(minY, node.position.y);
      maxX = Math.max(maxX, node.position.x + nodeWidth);
      maxY = Math.max(maxY, node.position.y + nodeHeight);
    });

    // Fit view with padding around the bounding box
    fitView({ padding: 0.2, duration: 300 });
  }, [nodes, fitView]);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-500">Loading workflow...</p>
        </div>
      </div>
    );
  }

  if (error && !workflow) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => router.push('/')}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Back to Workflows
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/')}
            className="text-gray-600 hover:text-gray-900 transition-colors flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span className="font-medium">Back</span>
          </button>
          <div className="h-6 w-px bg-gray-300"></div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-md">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
              </svg>
            </div>
            <div className="flex items-center gap-2">
              {isEditingName ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    onKeyDown={handleNameKeyDown}
                    onBlur={handleSaveWorkflowName}
                    autoFocus
                    className="text-xl font-bold text-gray-900 border-2 border-blue-500 rounded-lg px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
                    placeholder="Workflow name"
                  />
                  <button
                    onClick={handleSaveWorkflowName}
                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                    title="Save name (Enter)"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </button>
                  <button
                    onClick={handleCancelEditingName}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Cancel (Esc)"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 group">
                  <h1 className="text-xl font-bold text-gray-900">
                    {workflow?.name || 'Workflow Editor'}
                  </h1>
                  <button
                    onClick={handleStartEditingName}
                    className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                    title="Edit workflow name"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                </div>
              )}
              {!isEditingName && (
                <div className="ml-2">
                  <p className="text-xs text-gray-500">
                    {workflow?.status === 'draft' && 'Draft'}
                    {workflow?.status === 'pending_approval' && 'Pending Approval'}
                    {workflow?.status === 'approved' && 'Approved'}
                    {workflow?.status === 'rejected' && 'Rejected'}
                    {workflow?.status === 'production' && 'Production'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isModified && !saving && !saveSuccess && (
            <span className="text-sm text-amber-600 flex items-center gap-2 px-3 py-1.5 bg-amber-50 rounded-lg border border-amber-200">
              <span className="inline-block w-2 h-2 bg-amber-600 rounded-full animate-pulse"></span>
              <span className="font-medium">Unsaved changes</span>
            </span>
          )}
          {saveSuccess && (
            <span className="text-sm text-green-600 flex items-center gap-2 px-3 py-1.5 bg-green-50 rounded-lg border border-green-200">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span className="font-medium">Saved successfully</span>
            </span>
          )}
          {error && (
            <div className="text-sm text-red-600 flex items-center gap-2 px-3 py-1.5 bg-red-50 rounded-lg border border-red-200">
              <span className="font-medium">⚠️ {error}</span>
              <button
                onClick={() => setError(null)}
                className="text-red-400 hover:text-red-600 transition-colors"
                title="Dismiss error"
              >
                ×
              </button>
            </div>
          )}
          <div className="flex items-center gap-1 border-r border-gray-300 pr-3">
            <button
              onClick={handleUndo}
              disabled={!canUndo}
              className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors shadow-sm hover:shadow"
              title="Undo (Ctrl+Z)"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
            </button>
            <button
              onClick={handleRedo}
              disabled={!canRedo}
              className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors shadow-sm hover:shadow"
              title="Redo (Ctrl+Y)"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2m18-10l-6 6m6-6l-6-6" />
              </svg>
            </button>
          </div>
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors shadow-sm hover:shadow-md flex items-center gap-2"
            title="Export workflow as JSON"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export
          </button>
          <button
            onClick={handleValidate}
            disabled={validating}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-purple-400 disabled:cursor-not-allowed transition-colors shadow-sm hover:shadow-md flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {validating ? 'Validating...' : 'Validate'}
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !isModified}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors shadow-sm hover:shadow-md flex items-center gap-2 font-medium"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
            {saving ? 'Saving...' : 'Save'}
          </button>
          {workflow?.status === 'draft' && (
            <button
              onClick={handleSubmit}
              disabled={submitting || saving || !isValid}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed transition-colors shadow-sm hover:shadow-md flex items-center gap-2 font-medium"
              title={!isValid ? 'Please validate the workflow before submitting' : ''}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              {submitting ? 'Submitting...' : 'Submit for Approval'}
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Component Palette */}
        <ComponentPalette />

        {/* Canvas */}
        <div 
          className="flex-1 bg-gradient-to-br from-slate-50 to-blue-50 relative"
          ref={reactFlowWrapper}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
        >
          {/* Drop zone indicator */}
          {isDraggingOver && (
            <div className="absolute inset-0 z-10 pointer-events-none">
              <div className="absolute inset-4 border-4 border-dashed border-blue-400 bg-blue-50 bg-opacity-30 rounded-xl flex items-center justify-center backdrop-blur-sm">
                <div className="bg-white px-8 py-4 rounded-xl shadow-2xl border-2 border-blue-200">
                  <div className="flex items-center gap-3">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <p className="text-blue-600 font-semibold text-lg">Drop component here</p>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onMoveEnd={onMoveEnd}
            defaultViewport={viewport}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            isValidConnection={isValidConnection}
            connectionLineStyle={{
              stroke: '#3B82F6',
              strokeWidth: 3,
            }}
            connectionLineType={ConnectionLineType.Bezier}
            defaultEdgeOptions={{
              type: 'default',
              animated: false,
              style: { strokeWidth: 2.5, stroke: '#94A3B8' },
            }}
            fitView
            attributionPosition="bottom-left"
            multiSelectionKeyCode="Shift"
          >
            <Background 
              variant={BackgroundVariant.Dots} 
              gap={16} 
              size={1.5} 
              color="#CBD5E1"
              className="bg-gradient-to-br from-slate-50 to-blue-50"
            />
            <Controls />
            <Panel position="bottom-left" className="mb-2 ml-2">
              <button
                onClick={handleFitToScreen}
                className="bg-white hover:bg-gray-50 border border-gray-300 rounded-md px-3 py-2 text-sm font-medium text-gray-700 shadow-md hover:shadow-lg transition-all flex items-center gap-2"
                title="Fit all nodes to screen (adjusts zoom and position)"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                </svg>
                <span className="hidden sm:inline">Fit to Screen</span>
              </button>
            </Panel>
            <Panel position="top-right" className="bg-white px-3 py-2 rounded-md shadow-md text-xs text-gray-600 font-medium">
              <div className="flex items-center gap-3">
                <span title="Number of nodes in workflow">
                  <svg className="w-3 h-3 inline mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4z" />
                  </svg>
                  {nodes.length}
                </span>
                <span className="text-gray-300">|</span>
                <span title="Number of connections in workflow">
                  <svg className="w-3 h-3 inline mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" />
                  </svg>
                  {edges.length}
                </span>
              </div>
            </Panel>
          </ReactFlow>
        </div>

        {/* Properties Panel */}
        <PropertiesPanel
          selectedNode={selectedNode}
          onNodeUpdate={handleNodeUpdate}
        />
      </div>

      {/* Auto-save Recovery Dialog */}
      {showRecoveryDialog && autoSaveData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-600 text-xl">💾</span>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  Unsaved Changes Detected
                </h3>
                <p className="text-sm text-gray-600">
                  We found an auto-saved version of this workflow from{' '}
                  {autoSaveData.timestamp && (
                    <span className="font-medium">
                      {new Date(autoSaveData.timestamp).toLocaleString()}
                    </span>
                  )}
                  . Would you like to recover it?
                </p>
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-md p-3 mb-4">
              <p className="text-xs text-gray-500 mb-1">Auto-saved workflow:</p>
              <p className="text-sm font-medium text-gray-900">
                {autoSaveData.workflowName || 'Untitled Workflow'}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {autoSaveData.nodes?.length || 0} nodes, {autoSaveData.edges?.length || 0} connections
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleDiscardAutoSave}
                className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
              >
                Discard
              </button>
              <button
                onClick={handleRecoverFromAutoSave}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Recover
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Validation Panel */}
      {showValidationPanel && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50 max-h-80 overflow-y-auto">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold text-gray-900">
                  Validation Results
                </h3>
                {isValid ? (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                    ✓ No errors found
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                    {validationErrors.length} {validationErrors.length === 1 ? 'error' : 'errors'} found
                  </span>
                )}
              </div>
              <button
                onClick={() => setShowValidationPanel(false)}
                className="text-gray-400 hover:text-gray-600"
                title="Close validation panel"
              >
                ✕
              </button>
            </div>

            {!isValid && validationErrors.length > 0 && (
              <div className="space-y-3">
                {validationErrors.map((error, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-md"
                  >
                    <div className="flex-shrink-0 mt-0.5">
                      {error.type === 'missing_property' && (
                        <span className="text-red-600">⚠️</span>
                      )}
                      {error.type === 'disconnected_node' && (
                        <span className="text-orange-600">🔗</span>
                      )}
                      {error.type === 'circular_dependency' && (
                        <span className="text-red-600">🔄</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-red-900">
                        {error.type === 'missing_property' && 'Missing Required Property'}
                        {error.type === 'disconnected_node' && 'Disconnected Node'}
                        {error.type === 'circular_dependency' && 'Circular Dependency'}
                      </p>
                      <p className="text-sm text-red-700 mt-1">{error.message}</p>
                      {error.nodeId && (
                        <button
                          onClick={() => {
                            // Find and select the node with the error
                            const node = nodes.find((n) => n.id === error.nodeId);
                            if (node) {
                              setSelectedNode(node);
                              // Optionally, you could also center the viewport on this node
                            }
                          }}
                          className="text-xs text-red-600 hover:text-red-800 underline mt-1"
                        >
                          Go to node
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {isValid && (
              <div className="text-center py-8">
                <div className="text-6xl mb-4">✓</div>
                <p className="text-gray-600">
                  Your workflow is valid and ready to be submitted for approval.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Wrap with ReactFlowProvider
export default function WorkflowEditorPage() {
  return (
    <ReactFlowProvider>
      <WorkflowEditor />
    </ReactFlowProvider>
  );
}
