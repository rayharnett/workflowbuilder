'use client';

import { useEffect, useState } from 'react';
import TeamManagement from '@/ui-components/TeamManagement';

export default function TeamSettingsPage() {
  const [teamId, setTeamId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // In a real application, this would come from the authentication context
    // For now, we'll use a default team ID or get it from localStorage
    const defaultTeamId = process.env.NEXT_PUBLIC_DEFAULT_TEAM_ID || '000000000000000000000001';
    setTeamId(defaultTeamId);
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (!teamId) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-red-600">No team found</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold mb-8">Team Settings</h1>
      <TeamManagement teamId={teamId} />
    </div>
  );
}
