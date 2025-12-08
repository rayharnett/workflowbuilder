'use client';

import { useEffect, useState, useCallback } from 'react';
import { format } from 'date-fns';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  BackgroundVariant,
  Panel,
  Viewport,
  ReactFlowProvider,
  useReactFlow,
} from 'reactflow';
import 'reactflow/dist/style.css';
import WorkflowNode from './WorkflowNode';

interface WorkflowData {
  _id: string;
  name: string;
  description?: string;
  status: string;
  version: number;
  submittedAt?: string;
  submittedBy?: string;
  nodes: Node[];
  edges: Edge[];
  viewport: Viewport;
}

// Node types configuration
const nodeTypes = {
  default: WorkflowNode,
};

function ApprovalQueueContent() {
  const [workflows, setWorkflows] = useState<WorkflowData[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasApproverPermission, setHasApproverPermission] = useState(false);
  const [approvalComments, setApprovalComments] = useState('');
  const [actionInProgress, setActionInProgress] = useState(false);
  const { fitView } = useReactFlow();

  // Fetch pending workflows
  const fetchPendingWorkflows = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/workflows/pending');

      if (!response.ok) {
        throw new Error('Failed to fetch pending workflows');
      }

      const data = await response.json();
      setWorkflows(data.workflows || []);
      setHasApproverPermission(data.hasApproverPermission || false);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching pending workflows:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingWorkflows();
  }, [fetchPendingWorkflows]);

  // Fit view when workflow is selected
  useEffect(() => {
    if (selectedWorkflow && selectedWorkflow.nodes.length > 0) {
      // Small delay to ensure nodes are rendered
      setTimeout(() => {
        fitView({ padding: 0.2, duration: 300 });
      }, 100);
    }
  }, [selectedWorkflow, fitView]);

  const handleWorkflowSelect = (workflow: WorkflowData) => {
    setSelectedWorkflow(workflow);
    setApprovalComments('');
    setError(null);
  };

  const handleApprove = async () => {
    if (!selectedWorkflow) return;

    const confirmApprove = window.confirm(
      `Are you sure you want to approve "${selectedWorkflow.name}"? This will mark it as production-ready.`
    );

    if (!confirmApprove) return;

    try {
      setActionInProgress(true);
      setError(null);

      const response = await fetch(`/api/workflows/${selectedWorkflow._id}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          comments: approvalComments,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to approve workflow');
      }

      // Refresh the list and clear selection
      await fetchPendingWorkflows();
      setSelectedWorkflow(null);
      setApprovalComments('');
      
      alert('Workflow approved successfully!');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to approve workflow';
      setError(errorMessage);
      console.error('Error approving workflow:', err);
    } finally {
      setActionInProgress(false);
    }
  };

  const handleReject = async () => {
    if (!selectedWorkflow) return;

    if (!approvalComments.trim()) {
      setError('Please provide rejection comments');
      return;
    }

    const confirmReject = window.confirm(
      `Are you sure you want to reject "${selectedWorkflow.name}"? It will be returned to draft status.`
    );

    if (!confirmReject) return;

    try {
      setActionInProgress(true);
      setError(null);

      const response = await fetch(`/api/workflows/${selectedWorkflow._id}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          comments: approvalComments,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to reject workflow');
      }

      // Refresh the list and clear selection
      await fetchPendingWorkflows();
      setSelectedWorkflow(null);
      setApprovalComments('');
      
      alert('Workflow rejected successfully!');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reject workflow';
      setError(errorMessage);
      console.error('Error rejecting workflow:', err);
    } finally {
      setActionInProgress(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM d, yyyy h:mm a');
    } catch {
      return dateString;
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-500">Loading pending workflows...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <h1 className="text-2xl font-bold text-gray-900">Approval Queue</h1>
        <p className="text-sm text-gray-600 mt-1">
          Review and approve workflows submitted by your team
        </p>
        {!hasApproverPermission && (
          <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-sm text-yellow-800">
              ⚠️ You do not have approver permissions. Workflows will be displayed in read-only mode.
            </p>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Workflow List */}
        <div className="w-80 bg-white border-r border-gray-200 overflow-y-auto">
          {workflows.length === 0 ? (
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">All caught up!</h3>
              <p className="text-gray-500">No workflows pending approval at this time.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {workflows.map((workflow) => (
                <div
                  key={workflow._id}
                  onClick={() => handleWorkflowSelect(workflow)}
                  className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedWorkflow?._id === workflow._id ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                  }`}
                >
                  <h3 className="font-medium text-gray-900 mb-1">{workflow.name}</h3>
                  {workflow.description && (
                    <p className="text-sm text-gray-600 mb-2 line-clamp-2">{workflow.description}</p>
                  )}
                  <div className="text-xs text-gray-500 space-y-1">
                    <div>Version: {workflow.version}</div>
                    {workflow.submittedAt && (
                      <div>Submitted: {formatDate(workflow.submittedAt)}</div>
                    )}
                    <div>Nodes: {workflow.nodes.length}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Workflow Preview */}
        <div className="flex-1 flex flex-col">
          {selectedWorkflow ? (
            <>
              {/* Preview Header */}
              <div className="bg-white border-b border-gray-200 px-6 py-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">{selectedWorkflow.name}</h2>
                    {selectedWorkflow.description && (
                      <p className="text-sm text-gray-600 mt-1">{selectedWorkflow.description}</p>
                    )}
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                      <span>Version {selectedWorkflow.version}</span>
                      {selectedWorkflow.submittedAt && (
                        <span>Submitted {formatDate(selectedWorkflow.submittedAt)}</span>
                      )}
                    </div>
                  </div>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                    Pending Approval
                  </span>
                </div>
              </div>

              {/* Canvas Preview (Read-only) */}
              <div className="flex-1 bg-gray-50 relative">
                <ReactFlow
                  nodes={selectedWorkflow.nodes}
                  edges={selectedWorkflow.edges}
                  defaultViewport={selectedWorkflow.viewport}
                  nodeTypes={nodeTypes}
                  nodesDraggable={false}
                  nodesConnectable={false}
                  elementsSelectable={false}
                  panOnDrag={true}
                  zoomOnScroll={true}
                  fitView
                  attributionPosition="bottom-left"
                >
                  <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
                  <Controls showInteractive={false} />
                  <Panel position="top-right" className="bg-white p-2 rounded shadow-md text-sm text-gray-600">
                    Read-only Preview
                  </Panel>
                </ReactFlow>
              </div>

              {/* Action Panel */}
              {hasApproverPermission && (
                <div className="bg-white border-t border-gray-200 px-6 py-4">
                  <div className="max-w-3xl">
                    <label htmlFor="comments" className="block text-sm font-medium text-gray-700 mb-2">
                      Comments {!approvalComments.trim() && <span className="text-red-500">(required for rejection)</span>}
                    </label>
                    <textarea
                      id="comments"
                      value={approvalComments}
                      onChange={(e) => setApprovalComments(e.target.value)}
                      placeholder="Add comments about this workflow (optional for approval, required for rejection)..."
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={actionInProgress}
                    />
                    
                    {error && (
                      <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
                        <p className="text-sm text-red-800">{error}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-3 mt-4">
                      <button
                        onClick={handleApprove}
                        disabled={actionInProgress}
                        className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed transition-colors font-medium shadow-sm hover:shadow-md"
                        title="Approve this workflow for production deployment"
                      >
                        {actionInProgress ? 'Processing...' : 'Approve'}
                      </button>
                      <button
                        onClick={handleReject}
                        disabled={actionInProgress}
                        className="px-6 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:bg-red-400 disabled:cursor-not-allowed transition-colors font-medium shadow-sm hover:shadow-md"
                        title="Reject this workflow and return to draft status"
                      >
                        {actionInProgress ? 'Processing...' : 'Reject'}
                      </button>
                      <button
                        onClick={() => {
                          setSelectedWorkflow(null);
                          setApprovalComments('');
                          setError(null);
                        }}
                        disabled={actionInProgress}
                        className="px-6 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed transition-colors"
                        title="Cancel and return to workflow list"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-gray-500">Select a workflow to preview</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Wrap with ReactFlowProvider
export default function ApprovalQueue() {
  return (
    <ReactFlowProvider>
      <ApprovalQueueContent />
    </ReactFlowProvider>
  );
}
