'use client';

import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Filter, Download, ChevronDown, ChevronUp, X } from 'lucide-react';

interface ChangeDetail {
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

interface AuditLogEntry {
  _id: string;
  workflowId: string;
  workflowName: string;
  action: 'created' | 'updated' | 'deleted' | 'submitted' | 'approved' | 'rejected' | 'promoted' | 'restored' | 'duplicated';
  userId: string;
  userName: string;
  timestamp: string;
  changes?: ChangeDetail[];
  versionSnapshot?: VersionSnapshot;
  comments?: string;
  metadata?: Record<string, any>;
}

interface AuditLogFilters {
  workflowName?: string;
  userId?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
}

interface AuditLogViewerProps {
  workflowId?: string;
  onClose?: () => void;
}

export default function AuditLogViewer({ workflowId, onClose }: AuditLogViewerProps) {
  const [auditEntries, setAuditEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<AuditLogFilters>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    fetchAuditLog();
  }, [workflowId, filters, page]);

  const fetchAuditLog = async () => {
    try {
      setLoading(true);
      setError(null);

      // Build query parameters
      const params = new URLSearchParams();
      
      if (workflowId) {
        params.append('workflowId', workflowId);
      }
      
      if (filters.workflowName) {
        params.append('workflowName', filters.workflowName);
      }
      
      if (filters.userId) {
        params.append('userId', filters.userId);
      }
      
      if (filters.action) {
        params.append('action', filters.action);
      }
      
      if (filters.startDate) {
        params.append('startDate', filters.startDate);
      }
      
      if (filters.endDate) {
        params.append('endDate', filters.endDate);
      }
      
      params.append('page', page.toString());
      params.append('limit', '50');

      const response = await fetch(`/api/audit-log?${params.toString()}`);

      if (!response.ok) {
        throw new Error('Failed to fetch audit log');
      }

      const data = await response.json();
      setAuditEntries(data.auditEntries || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.totalCount || 0);
    } catch (err) {
      console.error('Error fetching audit log:', err);
      setError(err instanceof Error ? err.message : 'Failed to load audit log');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof AuditLogFilters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
    }));
    setPage(1); // Reset to first page when filters change
  };

  const clearFilters = () => {
    setFilters({});
    setPage(1);
  };

  const exportToCSV = () => {
    // Create CSV header
    const headers = ['Timestamp', 'Workflow', 'Action', 'User', 'Changes', 'Comments'];
    
    // Create CSV rows
    const rows = auditEntries.map(entry => [
      formatDate(entry.timestamp),
      entry.workflowName,
      entry.action,
      entry.userName,
      entry.changes?.map(c => `${c.field}: ${c.oldValue} → ${c.newValue}`).join('; ') || '',
      entry.comments || '',
    ]);

    // Combine headers and rows
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `audit-log-${new Date().toISOString()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM d, yyyy h:mm:ss a');
    } catch {
      return dateString;
    }
  };

  const formatValue = (value: any): string => {
    if (value === null || value === undefined) {
      return 'N/A';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  };

  const getActionBadgeColor = (action: AuditLogEntry['action']) => {
    const colors = {
      created: 'bg-green-100 text-green-800',
      updated: 'bg-blue-100 text-blue-800',
      deleted: 'bg-red-100 text-red-800',
      submitted: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      promoted: 'bg-purple-100 text-purple-800',
      restored: 'bg-indigo-100 text-indigo-800',
      duplicated: 'bg-gray-100 text-gray-800',
    };
    return colors[action] || 'bg-gray-100 text-gray-800';
  };

  const renderDetailedView = () => {
    if (!selectedEntry) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="p-6 border-b border-gray-200 flex justify-between items-start">
            <div>
              <h3 className="text-xl font-semibold text-gray-900">Audit Entry Details</h3>
              <p className="text-sm text-gray-500 mt-1">{formatDate(selectedEntry.timestamp)}</p>
            </div>
            <button
              onClick={() => setSelectedEntry(null)}
              className="text-gray-400 hover:text-gray-600"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {/* Basic Information */}
            <div className="mb-6">
              <h4 className="font-semibold text-gray-900 mb-3">Basic Information</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Workflow:</span>
                  <p className="text-gray-600 mt-1">{selectedEntry.workflowName}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Action:</span>
                  <p className="mt-1">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getActionBadgeColor(selectedEntry.action)}`}>
                      {selectedEntry.action}
                    </span>
                  </p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">User:</span>
                  <p className="text-gray-600 mt-1">{selectedEntry.userName}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Timestamp:</span>
                  <p className="text-gray-600 mt-1">{formatDate(selectedEntry.timestamp)}</p>
                </div>
              </div>
            </div>

            {/* Comments */}
            {selectedEntry.comments && (
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">Comments</h4>
                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded">{selectedEntry.comments}</p>
              </div>
            )}

            {/* Changes */}
            {selectedEntry.changes && selectedEntry.changes.length > 0 && (
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">Changes</h4>
                <div className="space-y-3">
                  {selectedEntry.changes.map((change, idx) => (
                    <div key={idx} className="bg-gray-50 p-4 rounded">
                      <p className="font-medium text-gray-700 mb-2">{change.field}</p>
                      <div className="space-y-1 text-sm">
                        <div className="flex items-start gap-2">
                          <span className="text-red-600 font-medium">Before:</span>
                          <span className="text-gray-600 flex-1 break-all">{formatValue(change.oldValue)}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-green-600 font-medium">After:</span>
                          <span className="text-gray-600 flex-1 break-all">{formatValue(change.newValue)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Version Snapshot */}
            {selectedEntry.versionSnapshot && (
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">Version Snapshot</h4>
                <div className="bg-gray-50 p-4 rounded space-y-2 text-sm">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="font-medium text-gray-700">Name:</span>
                      <p className="text-gray-600 mt-1">{selectedEntry.versionSnapshot.name}</p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Version:</span>
                      <p className="text-gray-600 mt-1">{selectedEntry.versionSnapshot.version}</p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Status:</span>
                      <p className="text-gray-600 mt-1">{selectedEntry.versionSnapshot.status}</p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Nodes:</span>
                      <p className="text-gray-600 mt-1">{selectedEntry.versionSnapshot.nodes?.length || 0}</p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Connections:</span>
                      <p className="text-gray-600 mt-1">{selectedEntry.versionSnapshot.edges?.length || 0}</p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Last Modified By:</span>
                      <p className="text-gray-600 mt-1">{selectedEntry.versionSnapshot.lastModifiedBy}</p>
                    </div>
                  </div>
                  {selectedEntry.versionSnapshot.description && (
                    <div className="pt-2 border-t border-gray-200">
                      <span className="font-medium text-gray-700">Description:</span>
                      <p className="text-gray-600 mt-1">{selectedEntry.versionSnapshot.description}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Metadata */}
            {selectedEntry.metadata && Object.keys(selectedEntry.metadata).length > 0 && (
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">Additional Metadata</h4>
                <pre className="bg-gray-50 p-4 rounded text-xs overflow-x-auto">
                  {JSON.stringify(selectedEntry.metadata, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading && auditEntries.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-600 mx-auto mb-4"></div>
          <div className="text-gray-600">Loading audit log...</div>
        </div>
      </div>
    );
  }

  if (error && auditEntries.length === 0) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-white p-4">
        <div className="text-red-600 mb-4">{error}</div>
        <button
          onClick={fetchAuditLog}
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
      <div className="p-4 border-b border-gray-200">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Audit Log</h2>
            <p className="text-sm text-gray-500 mt-1">
              {totalCount} {totalCount === 1 ? 'entry' : 'entries'} found
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
              title={`${showFilters ? 'Hide' : 'Show'} filter options`}
            >
              <Filter className="w-4 h-4" />
              Filters
              {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              onClick={exportToCSV}
              disabled={auditEntries.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors shadow-sm hover:shadow-md"
              title="Export audit log to CSV file"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-700 transition-colors"
                aria-label="Close"
                title="Close audit log viewer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="bg-gray-50 p-4 rounded space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {!workflowId && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Workflow Name
                  </label>
                  <input
                    type="text"
                    value={filters.workflowName || ''}
                    onChange={(e) => handleFilterChange('workflowName', e.target.value)}
                    placeholder="Search by workflow name"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Action Type
                </label>
                <select
                  value={filters.action || ''}
                  onChange={(e) => handleFilterChange('action', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Actions</option>
                  <option value="created">Created</option>
                  <option value="updated">Updated</option>
                  <option value="deleted">Deleted</option>
                  <option value="submitted">Submitted</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="promoted">Promoted</option>
                  <option value="restored">Restored</option>
                  <option value="duplicated">Duplicated</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={filters.startDate || ''}
                  onChange={(e) => handleFilterChange('startDate', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={filters.endDate || ''}
                  onChange={(e) => handleFilterChange('endDate', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            
            {Object.keys(filters).some(key => filters[key as keyof AuditLogFilters]) && (
              <button
                onClick={clearFilters}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Audit Entries Table */}
      <div className="flex-1 overflow-auto">
        {auditEntries.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No audit entries found</h3>
            <p className="text-gray-500">
              {Object.keys(filters).some(key => filters[key as keyof AuditLogFilters])
                ? 'Try adjusting your filters to see more results.'
                : 'Audit entries will appear here as workflows are created and modified.'}
            </p>
          </div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Workflow
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Changes
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {auditEntries.map((entry) => (
                <tr
                  key={entry._id}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => setSelectedEntry(entry)}
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatDate(entry.timestamp)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {entry.workflowName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getActionBadgeColor(entry.action)}`}>
                      {entry.action}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {entry.userName}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {entry.changes && entry.changes.length > 0 ? (
                      <span>{entry.changes.length} change{entry.changes.length !== 1 ? 's' : ''}</span>
                    ) : (
                      <span className="text-gray-400">No changes</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEntry(entry);
                      }}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Page {page} of {totalPages}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Detailed View Modal */}
      {renderDetailedView()}
    </div>
  );
}
