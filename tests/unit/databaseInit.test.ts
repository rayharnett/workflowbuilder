import { describe, it, expect, beforeAll } from 'vitest';
import { COLLECTIONS, getAllCollectionNames, getCollectionConfig } from '@/lib/db/collections';

describe('Database Collections Configuration', () => {
  describe('COLLECTIONS constant', () => {
    it('should define all required collections', () => {
      expect(COLLECTIONS).toBeDefined();
      expect(Array.isArray(COLLECTIONS)).toBe(true);
      expect(COLLECTIONS.length).toBeGreaterThan(0);
    });

    it('should have workflows collection', () => {
      const workflows = COLLECTIONS.find(c => c.name === 'workflowagent_workflows');
      expect(workflows).toBeDefined();
      expect(workflows?.indices.length).toBeGreaterThan(0);
    });

    it('should have auditlogs collection', () => {
      const auditlogs = COLLECTIONS.find(c => c.name === 'workflowagent_auditlogs');
      expect(auditlogs).toBeDefined();
      expect(auditlogs?.indices.length).toBeGreaterThan(0);
    });

    it('should have teams collection', () => {
      const teams = COLLECTIONS.find(c => c.name === 'workflowagent_teams');
      expect(teams).toBeDefined();
      expect(teams?.indices.length).toBeGreaterThan(0);
    });

    it('should have components collection', () => {
      const components = COLLECTIONS.find(c => c.name === 'workflowagent_components');
      expect(components).toBeDefined();
      expect(components?.indices.length).toBeGreaterThan(0);
    });
  });

  describe('Index Definitions', () => {
    it('should have valid index definitions for workflows', () => {
      const workflows = COLLECTIONS.find(c => c.name === 'workflows');
      
      workflows?.indices.forEach(index => {
        expect(index.fields).toBeDefined();
        expect(Object.keys(index.fields).length).toBeGreaterThan(0);
        
        if (index.options) {
          expect(index.options.name).toBeDefined();
          expect(typeof index.options.name).toBe('string');
        }
      });
    });

    it('should have unique index names within each collection', () => {
      COLLECTIONS.forEach(collection => {
        const indexNames = collection.indices
          .map(idx => idx.options?.name)
          .filter(name => name !== undefined);
        
        const uniqueNames = new Set(indexNames);
        expect(uniqueNames.size).toBe(indexNames.length);
      });
    });

    it('should have background option set for all indices', () => {
      COLLECTIONS.forEach(collection => {
        collection.indices.forEach(index => {
          if (index.options) {
            expect(index.options.background).toBe(true);
          }
        });
      });
    });
  });

  describe('Helper Functions', () => {
    it('should return all collection names', () => {
      const names = getAllCollectionNames();
      
      expect(Array.isArray(names)).toBe(true);
      expect(names).toContain('workflowagent_workflows');
      expect(names).toContain('workflowagent_auditlogs');
      expect(names).toContain('workflowagent_teams');
      expect(names).toContain('workflowagent_components');
    });

    it('should get collection config by name', () => {
      const config = getCollectionConfig('workflowagent_workflows');
      
      expect(config).toBeDefined();
      expect(config?.name).toBe('workflowagent_workflows');
      expect(config?.indices).toBeDefined();
    });

    it('should return undefined for non-existent collection', () => {
      const config = getCollectionConfig('nonexistent');
      
      expect(config).toBeUndefined();
    });
  });

  describe('Workflows Collection Indices', () => {
    let workflowsConfig: any;

    beforeAll(() => {
      workflowsConfig = COLLECTIONS.find(c => c.name === 'workflowagent_workflows');
    });

    it('should have team and status index', () => {
      const index = workflowsConfig?.indices.find(
        (idx: any) => idx.options?.name === 'idx_team_status'
      );
      
      expect(index).toBeDefined();
      expect(index.fields.teamId).toBe(1);
      expect(index.fields.status).toBe(1);
    });

    it('should have team and lastModifiedAt index', () => {
      const index = workflowsConfig?.indices.find(
        (idx: any) => idx.options?.name === 'idx_team_lastmodified'
      );
      
      expect(index).toBeDefined();
      expect(index.fields.teamId).toBe(1);
      expect(index.fields.lastModifiedAt).toBe(-1);
    });

    it('should have text search index', () => {
      const index = workflowsConfig?.indices.find(
        (idx: any) => idx.options?.name === 'idx_text_search'
      );
      
      expect(index).toBeDefined();
      expect(index.fields.name).toBe('text');
      expect(index.fields.description).toBe('text');
    });
  });

  describe('AuditLogs Collection Indices', () => {
    let auditlogsConfig: any;

    beforeAll(() => {
      auditlogsConfig = COLLECTIONS.find(c => c.name === 'workflowagent_auditlogs');
    });

    it('should have workflow and timestamp index', () => {
      const index = auditlogsConfig?.indices.find(
        (idx: any) => idx.options?.name === 'idx_workflow_timestamp'
      );
      
      expect(index).toBeDefined();
      expect(index.fields.workflowId).toBe(1);
      expect(index.fields.timestamp).toBe(-1);
    });

    it('should have user and timestamp index', () => {
      const index = auditlogsConfig?.indices.find(
        (idx: any) => idx.options?.name === 'idx_user_timestamp'
      );
      
      expect(index).toBeDefined();
      expect(index.fields.userId).toBe(1);
      expect(index.fields.timestamp).toBe(-1);
    });

    it('should have timestamp index', () => {
      const index = auditlogsConfig?.indices.find(
        (idx: any) => idx.options?.name === 'idx_timestamp'
      );
      
      expect(index).toBeDefined();
      expect(index.fields.timestamp).toBe(-1);
    });
  });
});
