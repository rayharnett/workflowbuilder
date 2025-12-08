import mongoose, { Schema, Document, Model } from 'mongoose';

// TeamMember interface
export interface ITeamMember {
  userId: mongoose.Types.ObjectId;
  userName: string;
  email: string;
  role: 'member' | 'business_approver' | 'delegate';
  addedAt: Date;
}

// Team interface
export interface ITeam extends Document {
  name: string;
  members: ITeamMember[];
}

// TeamMember schema
const TeamMemberSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
  userName: { type: String, required: true },
  email: { type: String, required: true },
  role: {
    type: String,
    enum: ['member', 'business_approver', 'delegate'],
    default: 'member',
    required: true,
  },
  addedAt: { type: Date, default: Date.now, required: true },
}, { _id: false });

// Team schema
const TeamSchema = new Schema<ITeam>({
  name: { type: String, required: true },
  members: { type: [TeamMemberSchema], default: [] },
});

// Indexes for performance
TeamSchema.index({ 'members.userId': 1 });

// Export model
const Team: Model<ITeam> = mongoose.models.Team || mongoose.model<ITeam>('Team', TeamSchema);

export default Team;
