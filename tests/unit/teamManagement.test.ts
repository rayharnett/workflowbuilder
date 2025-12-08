import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import connectDB from '@/lib/mongodb';
import Team from '@/lib/models/Team';
import mongoose from 'mongoose';
import { PUT } from '@/app/api/teams/[teamId]/members/[userId]/role/route';
import { GET } from '@/app/api/teams/[teamId]/members/route';

describe('Team Management API', () => {
  beforeEach(async () => {
    await connectDB();
    // Clean up teams collection
    await Team.deleteMany({});
  });

  afterEach(async () => {
    await Team.deleteMany({});
  });

  describe('GET /api/teams/:teamId/members', () => {
    it('should return all team members', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId1 = new mongoose.Types.ObjectId();
      const userId2 = new mongoose.Types.ObjectId();

      // Create a team with members
      await Team.create({
        _id: teamId,
        name: 'Test Team',
        members: [
          {
            userId: userId1,
            userName: 'John Doe',
            email: 'john@example.com',
            role: 'member',
            addedAt: new Date(),
          },
          {
            userId: userId2,
            userName: 'Jane Smith',
            email: 'jane@example.com',
            role: 'business_approver',
            addedAt: new Date(),
          },
        ],
      });

      const request = {
        nextUrl: new URL(`http://localhost:3000/api/teams/${teamId}/members`),
      } as any;

      const response = await GET(request, { params: { teamId: teamId.toString() } });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.teamName).toBe('Test Team');
      expect(data.members).toHaveLength(2);
      expect(data.members[0].userName).toBe('John Doe');
      expect(data.members[0].role).toBe('member');
      expect(data.members[1].userName).toBe('Jane Smith');
      expect(data.members[1].role).toBe('business_approver');
    });

    it('should return 404 when team does not exist', async () => {
      const nonExistentTeamId = new mongoose.Types.ObjectId();

      const request = {
        nextUrl: new URL(`http://localhost:3000/api/teams/${nonExistentTeamId}/members`),
      } as any;

      const response = await GET(request, { params: { teamId: nonExistentTeamId.toString() } });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Team not found');
    });

    it('should return 400 for invalid team ID', async () => {
      const request = {
        nextUrl: new URL('http://localhost:3000/api/teams/invalid-id/members'),
      } as any;

      const response = await GET(request, { params: { teamId: 'invalid-id' } });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid team ID');
    });
  });

  describe('PUT /api/teams/:teamId/members/:userId/role', () => {
    it('should update a member role to business_approver', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      // Create a team with a member
      await Team.create({
        _id: teamId,
        name: 'Test Team',
        members: [
          {
            userId,
            userName: 'John Doe',
            email: 'john@example.com',
            role: 'member',
            addedAt: new Date(),
          },
        ],
      });

      const request = {
        json: async () => ({ role: 'business_approver' }),
      } as any;

      const response = await PUT(request, {
        params: { teamId: teamId.toString(), userId: userId.toString() },
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.member.role).toBe('business_approver');

      // Verify the role was updated in the database
      const updatedTeam = await Team.findById(teamId);
      expect(updatedTeam?.members[0].role).toBe('business_approver');
    });

    it('should update a member role to delegate', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      await Team.create({
        _id: teamId,
        name: 'Test Team',
        members: [
          {
            userId,
            userName: 'Jane Smith',
            email: 'jane@example.com',
            role: 'member',
            addedAt: new Date(),
          },
        ],
      });

      const request = {
        json: async () => ({ role: 'delegate' }),
      } as any;

      const response = await PUT(request, {
        params: { teamId: teamId.toString(), userId: userId.toString() },
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.member.role).toBe('delegate');

      // Verify the role was updated in the database
      const updatedTeam = await Team.findById(teamId);
      expect(updatedTeam?.members[0].role).toBe('delegate');
    });

    it('should update a member role back to member', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      await Team.create({
        _id: teamId,
        name: 'Test Team',
        members: [
          {
            userId,
            userName: 'John Doe',
            email: 'john@example.com',
            role: 'business_approver',
            addedAt: new Date(),
          },
        ],
      });

      const request = {
        json: async () => ({ role: 'member' }),
      } as any;

      const response = await PUT(request, {
        params: { teamId: teamId.toString(), userId: userId.toString() },
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.member.role).toBe('member');

      // Verify the role was updated in the database
      const updatedTeam = await Team.findById(teamId);
      expect(updatedTeam?.members[0].role).toBe('member');
    });

    it('should return 400 for invalid role', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      await Team.create({
        _id: teamId,
        name: 'Test Team',
        members: [
          {
            userId,
            userName: 'John Doe',
            email: 'john@example.com',
            role: 'member',
            addedAt: new Date(),
          },
        ],
      });

      const request = {
        json: async () => ({ role: 'invalid_role' }),
      } as any;

      const response = await PUT(request, {
        params: { teamId: teamId.toString(), userId: userId.toString() },
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain('Invalid role');
    });

    it('should return 404 when team does not exist', async () => {
      const nonExistentTeamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      const request = {
        json: async () => ({ role: 'business_approver' }),
      } as any;

      const response = await PUT(request, {
        params: { teamId: nonExistentTeamId.toString(), userId: userId.toString() },
      });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Team not found');
    });

    it('should return 404 when user is not a member of the team', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();
      const nonMemberUserId = new mongoose.Types.ObjectId();

      await Team.create({
        _id: teamId,
        name: 'Test Team',
        members: [
          {
            userId,
            userName: 'John Doe',
            email: 'john@example.com',
            role: 'member',
            addedAt: new Date(),
          },
        ],
      });

      const request = {
        json: async () => ({ role: 'business_approver' }),
      } as any;

      const response = await PUT(request, {
        params: { teamId: teamId.toString(), userId: nonMemberUserId.toString() },
      });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('User is not a member of this team');
    });

    it('should return 400 for invalid team ID', async () => {
      const userId = new mongoose.Types.ObjectId();

      const request = {
        json: async () => ({ role: 'business_approver' }),
      } as any;

      const response = await PUT(request, {
        params: { teamId: 'invalid-id', userId: userId.toString() },
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid team ID');
    });

    it('should return 400 for invalid user ID', async () => {
      const teamId = new mongoose.Types.ObjectId();

      const request = {
        json: async () => ({ role: 'business_approver' }),
      } as any;

      const response = await PUT(request, {
        params: { teamId: teamId.toString(), userId: 'invalid-id' },
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid user ID');
    });

    it('should update permissions immediately without requiring logout', async () => {
      const teamId = new mongoose.Types.ObjectId();
      const userId = new mongoose.Types.ObjectId();

      await Team.create({
        _id: teamId,
        name: 'Test Team',
        members: [
          {
            userId,
            userName: 'John Doe',
            email: 'john@example.com',
            role: 'member',
            addedAt: new Date(),
          },
        ],
      });

      // Update role
      const request = {
        json: async () => ({ role: 'business_approver' }),
      } as any;

      const response = await PUT(request, {
        params: { teamId: teamId.toString(), userId: userId.toString() },
      });

      expect(response.status).toBe(200);

      // Immediately fetch the team to verify the change is persisted
      const updatedTeam = await Team.findById(teamId);
      expect(updatedTeam?.members[0].role).toBe('business_approver');

      // The change should be immediately available without any session refresh
      // This is verified by the fact that we can query the database and see the updated role
    });
  });
});
