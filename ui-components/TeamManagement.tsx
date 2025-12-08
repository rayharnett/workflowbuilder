'use client';

import { useEffect, useState } from 'react';

interface TeamMember {
  userId: string;
  userName: string;
  email: string;
  role: 'member' | 'business_approver' | 'delegate';
  addedAt: string;
}

interface TeamManagementProps {
  teamId: string;
}

export default function TeamManagement({ teamId }: TeamManagementProps) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [teamName, setTeamName] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingMember, setUpdatingMember] = useState<string | null>(null);

  useEffect(() => {
    fetchTeamMembers();
  }, [teamId]);

  const fetchTeamMembers = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/teams/${teamId}/members`);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch team members');
      }

      const data = await response.json();
      setTeamName(data.teamName);
      setMembers(data.members);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const updateMemberRole = async (userId: string, newRole: string) => {
    try {
      setUpdatingMember(userId);
      setError(null);

      const response = await fetch(`/api/teams/${teamId}/members/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: newRole }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update member role');
      }

      const data = await response.json();

      // Update the local state immediately (optimistic update)
      setMembers((prevMembers) =>
        prevMembers.map((member) =>
          member.userId === userId
            ? { ...member, role: data.member.role }
            : member
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      // Revert the optimistic update by refetching
      await fetchTeamMembers();
    } finally {
      setUpdatingMember(null);
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'business_approver':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'delegate':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case 'business_approver':
        return 'Business Approver';
      case 'delegate':
        return 'Delegate';
      default:
        return 'Member';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-lg">Loading team members...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold">
            {teamName || 'Team Members'}
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Manage team member roles and permissions
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Added
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {members.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    No team members found
                  </td>
                </tr>
              ) : (
                members.map((member) => (
                  <tr key={member.userId} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {member.userName}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-600">{member.email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${getRoleBadgeColor(
                          member.role
                        )}`}
                      >
                        {getRoleDisplayName(member.role)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {new Date(member.addedAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <select
                        value={member.role}
                        onChange={(e) =>
                          updateMemberRole(member.userId, e.target.value)
                        }
                        disabled={updatingMember === member.userId}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                      >
                        <option value="member">Member</option>
                        <option value="business_approver">Business Approver</option>
                        <option value="delegate">Delegate</option>
                      </select>
                      {updatingMember === member.userId && (
                        <div className="text-xs text-gray-500 mt-1">
                          Updating...
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-blue-900 mb-2">
          Role Descriptions
        </h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>
            <strong>Member:</strong> Can create and edit workflows
          </li>
          <li>
            <strong>Business Approver:</strong> Can approve workflows for production
            deployment
          </li>
          <li>
            <strong>Delegate:</strong> Can approve workflows on behalf of the Business
            Approver
          </li>
        </ul>
        <p className="text-xs text-blue-700 mt-3">
          Note: Permission changes take effect immediately without requiring logout
        </p>
      </div>
    </div>
  );
}
