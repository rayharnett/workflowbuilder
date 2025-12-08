'use client';

import React, { useState, useEffect } from 'react';

interface VersionChange {
  field: string;
  oldValue: any;
  newValue: any;
}

interface VersionSnapshot {
  name: string;
  description?: string;
  status: string;
  version: number;
  nodes: any[];
  edges: any[];
  viewport: {
    x: number;
    y: number;
    zoom: number;
  };
  lastModifiedBy: string;
  lastModifiedAt: string;
}

interface Version {
  _id: string;
  version: number;
  action: string;
  editor: string;
  editorId: string;
  timestamp: string;
  changes: VersionChange[];
  comments?: string;
  metadata?: Record<string, any>;
  snapshot: VersionSnapshot;
}

interface VersionHistoryPanelProps {
  workflowId: string;
  onRestore?: (version: number) => void;
  onClose?: () => void;
}

export default function VersionHistoryPanel({
  workflowId,
  onRestore,
  onClose,
}: VersionHistoryPanelProps) {
  const [versions, setVersions] = useState<Version[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVersion, setSelectedVersion] = useState<Version | null>(null);
  const [compareVersion, setCompareVersion] = useState<Version | null>(null);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    fetchVersionHistory();
  }, [workflowId]);

  const fetchVersionHistory = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/workflows/${workflowId}/versions`);

      if (!response.ok) {
        throw new Error('Failed to fetch version history');
      }

      const data = await response.json();
      setVersions(data.versions || []);
    } catch (err) {
      console.error('Error fetching version history:', err);
      setError(err instanceof Error ? err.message : 'Failed to load version history');
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (versionNumber: number) => {
    if (!confirm(`Are you sure you want to restore to version ${versionNumber}? This will create a new version with the restored content.`)) {
      return;
    }

    try {
      setRestoring(true);
      setError(null);

      const response = await fetch(`/api/workflows/${workflowId}/restore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          versionNumber,
          userId: null, // In production, this would come from auth
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to restore version');
      }

      const data = await response.json();
      
      // Refresh version history
      await fetchVersionHistory();
      
      // Call onRestore callback if provided
      if (onRestore) {
        onRestore(versionNumber);
      }

      alert(data.message || 'Version restored successfully');
    } catch (err) {
      console.error('Error restoring version:', err);
      setError(err instanceof Error ? err.message : 'Failed to restore version');
    } finally {
      setRestoring(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatChangeValue = (value: any): string => {
    if (value === null || value === undefined) {
      return 'N/A';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  };

  const renderVersionDetails = (version: Version) => {
    return (
      <div className="p-4 border-t border-gray-200">
        <div className="mb-4">
          <h4 className="font-semibold text-lg mb-2">Version {version.version} Details</h4>
          <div className="text-sm text-gray-600 space-y-1">
            <p><span className="font-medium">Action:</span> {version.action}</p>
            <p><span className="font-medium">Editor:</span> {version.editor}</p>
            <p><span className="font-medium">Date:</span> {formatDate(version.timestamp)}</p>
            {version.comments && (
              <p><span className="font-medium">Comments:</span> {version.comments}</p>
            )}
          </div>
        </div>

        {version.changes && version.changes.length > 0 && (
          <div className="mb-4">
            <h5 className="font-medium text-sm mb-2">Changes:</h5>
            <div className="space-y-2">
              {version.changes.map((change, idx) => (
                <div key={idx} className="text-sm bg-gray-50 p-2 rounded">
                  <p className="font-medium text-gray-700">{change.field}</p>
                  <p className="text-red-600">- {formatChangeValue(change.oldValue)}</p>
                  <p className="text-green-600">+ {formatChangeValue(change.newValue)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {version.snapshot && (
          <div className="mb-4">
            <h5 className="font-medium text-sm mb-2">Snapshot Summary:</h5>
            <div className="text-sm text-gray-600 space-y-1">
              <p><span className="font-medium">Name:</span> {version.snapshot.name}</p>
              {version.snapshot.description && (
                <p><span className="font-medium">Description:</span> {version.snapshot.description}</p>
              )}
              <p><span className="font-medium">Status:</span> {version.snapshot.status}</p>
              <p><span className="font-medium">Nodes:</span> {version.snapshot.nodes?.length || 0}</p>
              <p><span className="font-medium">Connections:</span> {version.snapshot.edges?.length || 0}</p>
            </div>
          </div>
        )}

        <button
          onClick={() => handleRestore(version.version)}
          disabled={restoring}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {restoring ? 'Restoring...' : 'Restore This Version'}
        </button>
      </div>
    );
  };

  const renderComparison = () => {
    if (!selectedVersion || !compareVersion) {
      return null;
    }

    const v1 = selectedVersion.snapshot;
    const v2 = compareVersion.snapshot;

    return (
      <div className="p-4 border-t border-gray-200">
        <h4 className="font-semibold text-lg mb-4">
          Comparing Version {selectedVersion.version} vs Version {compareVersion.version}
        </h4>

        <div className="space-y-4">
          {v1.name !== v2.name && (
            <div className="text-sm">
              <p className="font-medium text-gray-700">Name:</p>
              <p className="text-red-600">- {v1.name}</p>
              <p className="text-green-600">+ {v2.name}</p>
            </div>
          )}

          {v1.description !== v2.description && (
            <div className="text-sm">
              <p className="font-medium text-gray-700">Description:</p>
              <p className="text-red-600">- {v1.description || 'N/A'}</p>
              <p className="text-green-600">+ {v2.description || 'N/A'}</p>
            </div>
          )}

          {v1.status !== v2.status && (
            <div className="text-sm">
              <p className="font-medium text-gray-700">Status:</p>
              <p className="text-red-600">- {v1.status}</p>
              <p className="text-green-600">+ {v2.status}</p>
            </div>
          )}

          {(v1.nodes?.length || 0) !== (v2.nodes?.length || 0) && (
            <div className="text-sm">
              <p className="font-medium text-gray-700">Nodes:</p>
              <p className="text-red-600">- {v1.nodes?.length || 0} nodes</p>
              <p className="text-green-600">+ {v2.nodes?.length || 0} nodes</p>
            </div>
          )}

          {(v1.edges?.length || 0) !== (v2.edges?.length || 0) && (
            <div className="text-sm">
              <p className="font-medium text-gray-700">Connections:</p>
              <p className="text-red-600">- {v1.edges?.length || 0} connections</p>
              <p className="text-green-600">+ {v2.edges?.length || 0} connections</p>
            </div>
          )}
        </div>

        <button
          onClick={() => {
            setSelectedVersion(null);
            setCompareVersion(null);
          }}
          className="mt-4 w-full px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
        >
          Clear Comparison
        </button>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-white">
        <div className="text-gray-600">Loading version history...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-white p-4">
        <div className="text-red-600 mb-4">{error}</div>
        <button
          onClick={fetchVersionHistory}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex justify-between items-center">
        <h3 className="text-xl font-semibold">Version History</h3>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
            aria-label="Close"
          >
            ✕
          </button>
        )}
      </div>

      {/* Version Timeline */}
      <div className="flex-1 overflow-y-auto">
        {versions.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            No version history available
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {versions.map((version) => (
              <div
                key={version._id}
                className={`p-4 hover:bg-gray-50 cursor-pointer ${
                  selectedVersion?._id === version._id ? 'bg-blue-50' : ''
                }`}
                onClick={() => {
                  if (selectedVersion?._id === version._id) {
                    setSelectedVersion(null);
                  } else if (compareVersion) {
                    setCompareVersion(null);
                    setSelectedVersion(version);
                  } else {
                    setSelectedVersion(version);
                  }
                }}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900">
                        Version {version.version}
                      </span>
                      <span className="text-xs px-2 py-1 bg-gray-200 text-gray-700 rounded">
                        {version.action}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      {version.editor} • {formatDate(version.timestamp)}
                    </div>
                    {version.changes && version.changes.length > 0 && (
                      <div className="text-xs text-gray-500 mt-1">
                        {version.changes.length} change{version.changes.length !== 1 ? 's' : ''}
                      </div>
                    )}
                  </div>
                  {selectedVersion && selectedVersion._id !== version._id && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setCompareVersion(version);
                      }}
                      className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                    >
                      Compare
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Details Panel */}
      {selectedVersion && !compareVersion && renderVersionDetails(selectedVersion)}
      {selectedVersion && compareVersion && renderComparison()}
    </div>
  );
}
