/**
 * MongoDB Collections Configuration
 * 
 * This file defines all MongoDB collections and their indices
 * for the Workflow Designer application.
 */

import mongoose from 'mongoose';

export interface IndexDefinition {
  fields: Record<string, 1 | -1 | 'text'>;
  options?: mongoose.IndexOptions;
}

export interface CollectionConfig {
  name: string;
  indices: IndexDefinition[];
}

/**
 * All MongoDB collections used in the application
 */
export const COLLECTIONS: CollectionConfig[] = [
  {
    name: 'workflowagent_workflows',
    indices: [
      {
        fields: { teamId: 1, status: 1 },
        options: {
          name: 'idx_team_status',
          background: true,
        },
      },
      {
        fields: { teamId: 1, lastModifiedAt: -1 },
        options: {
          name: 'idx_team_lastmodified',
          background: true,
        },
      },
      {
        fields: { name: 'text', description: 'text' },
        options: {
          name: 'idx_text_search',
          background: true,
          weights: {
            name: 10,
            description: 5,
          },
        },
      },
      {
        fields: { createdBy: 1, createdAt: -1 },
        options: {
          name: 'idx_creator_created',
          background: true,
        },
      },
      {
        fields: { status: 1, submittedAt: -1 },
        options: {
          name: 'idx_status_submitted',
          background: true,
          sparse: true,
        },
      },
    ],
  },
  {
    name: 'workflowagent_auditlogs',
    indices: [
      {
        fields: { workflowId: 1, timestamp: -1 },
        options: {
          name: 'idx_workflow_timestamp',
          background: true,
        },
      },
      {
        fields: { userId: 1, timestamp: -1 },
        options: {
          name: 'idx_user_timestamp',
          background: true,
        },
      },
      {
        fields: { timestamp: -1 },
        options: {
          name: 'idx_timestamp',
          background: true,
        },
      },
      {
        fields: { action: 1, timestamp: -1 },
        options: {
          name: 'idx_action_timestamp',
          background: true,
        },
      },
      {
        fields: { workflowName: 'text' },
        options: {
          name: 'idx_workflow_name_text',
          background: true,
        },
      },
    ],
  },
  {
    name: 'workflowagent_teams',
    indices: [
      {
        fields: { 'members.userId': 1 },
        options: {
          name: 'idx_members_userid',
          background: true,
        },
      },
      {
        fields: { name: 1 },
        options: {
          name: 'idx_team_name',
          background: true,
          unique: true,
        },
      },
      {
        fields: { 'members.role': 1 },
        options: {
          name: 'idx_members_role',
          background: true,
        },
      },
    ],
  },
  {
    name: 'workflowagent_components',
    indices: [
      {
        fields: { id: 1 },
        options: {
          name: 'idx_component_id',
          background: true,
          unique: true,
        },
      },
      {
        fields: { category: 1 },
        options: {
          name: 'idx_category',
          background: true,
        },
      },
      {
        fields: { name: 'text', description: 'text' },
        options: {
          name: 'idx_component_text_search',
          background: true,
          weights: {
            name: 10,
            description: 5,
          },
        },
      },
    ],
  },
];

/**
 * Get collection configuration by name
 */
export function getCollectionConfig(collectionName: string): CollectionConfig | undefined {
  return COLLECTIONS.find(c => c.name === collectionName);
}

/**
 * Get all collection names
 */
export function getAllCollectionNames(): string[] {
  return COLLECTIONS.map(c => c.name);
}
