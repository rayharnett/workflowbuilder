/**
 * Seed script to create a test team with members
 * Run with: npx tsx scripts/seed-team.ts
 */

import mongoose from 'mongoose';
import connectDB from '../lib/mongodb';
import Team from '../lib/models/Team';

async function seedTeam() {
  try {
    console.log('Connecting to database...');
    await connectDB();

    console.log('Clearing existing teams...');
    await Team.deleteMany({});

    const teamId = new mongoose.Types.ObjectId('000000000000000000000001');
    const userId1 = new mongoose.Types.ObjectId('100000000000000000000001');
    const userId2 = new mongoose.Types.ObjectId('100000000000000000000002');
    const userId3 = new mongoose.Types.ObjectId('100000000000000000000003');
    const userId4 = new mongoose.Types.ObjectId('100000000000000000000004');

    console.log('Creating test team...');
    const team = await Team.create({
      _id: teamId,
      name: 'Engineering Team',
      members: [
        {
          userId: userId1,
          userName: 'Alice Johnson',
          email: 'alice@example.com',
          role: 'business_approver',
          addedAt: new Date('2024-01-15'),
        },
        {
          userId: userId2,
          userName: 'Bob Smith',
          email: 'bob@example.com',
          role: 'delegate',
          addedAt: new Date('2024-02-01'),
        },
        {
          userId: userId3,
          userName: 'Charlie Brown',
          email: 'charlie@example.com',
          role: 'member',
          addedAt: new Date('2024-03-10'),
        },
        {
          userId: userId4,
          userName: 'Diana Prince',
          email: 'diana@example.com',
          role: 'member',
          addedAt: new Date('2024-04-05'),
        },
      ],
    });

    console.log('✓ Team created successfully!');
    console.log(`  Team ID: ${team._id}`);
    console.log(`  Team Name: ${team.name}`);
    console.log(`  Members: ${team.members.length}`);
    console.log('\nTeam Members:');
    team.members.forEach((member, index) => {
      console.log(`  ${index + 1}. ${member.userName} (${member.email}) - ${member.role}`);
    });

    console.log('\n✓ Seed completed successfully!');
    console.log('\nYou can now access the team settings page at:');
    console.log('  http://localhost:3000/team-settings');
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding team:', error);
    process.exit(1);
  }
}

seedTeam();
