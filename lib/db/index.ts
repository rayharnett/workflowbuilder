/**
 * Database Utilities
 * 
 * Central export point for all database-related utilities
 */

export { COLLECTIONS, getCollectionConfig, getAllCollectionNames } from './collections';
export type { CollectionConfig, IndexDefinition } from './collections';

export { 
  initializeDatabase, 
  dropAllCollections, 
  verifyDatabase 
} from './initializeDatabase';

export { 
  runStartupTasks, 
  resetInitialization, 
  isStartupComplete 
} from './startup';

export { ensureDatabaseInitialized } from './ensureInitialized';
