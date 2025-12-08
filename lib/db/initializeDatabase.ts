/**
 * Database Initialization
 * 
 * This module handles the creation of MongoDB collections and indices
 * on application startup.
 */

import mongoose from 'mongoose';
import connectDB from '../mongodb';
import { COLLECTIONS, CollectionConfig } from './collections';

// Import models to ensure they are registered
import '../models/Workflow';
import '../models/AuditLog';
import '../models/Team';
import '../models/Component';

interface InitializationResult {
  success: boolean;
  collectionsCreated: string[];
  indicesCreated: { collection: string; index: string }[];
  errors: { collection: string; error: string }[];
}

/**
 * Create a collection if it doesn't exist
 */
async function ensureCollection(db: mongoose.mongo.Db, collectionName: string): Promise<boolean> {
  try {
    const collections = await db.listCollections({ name: collectionName }).toArray();
    
    if (collections.length === 0) {
      await db.createCollection(collectionName);
      console.log(`✓ Created collection: ${collectionName}`);
      return true;
    } else {
      console.log(`  Collection already exists: ${collectionName}`);
      return false;
    }
  } catch (error) {
    console.error(`✗ Error creating collection ${collectionName}:`, error);
    throw error;
  }
}

/**
 * Create indices for a collection
 */
async function createIndices(
  collection: mongoose.mongo.Collection,
  collectionName: string,
  config: CollectionConfig
): Promise<{ created: string[]; errors: string[] }> {
  const created: string[] = [];
  const errors: string[] = [];

  for (const indexDef of config.indices) {
    try {
      const indexName = indexDef.options?.name || Object.keys(indexDef.fields).join('_');
      
      // Check if index already exists
      const existingIndices = await collection.listIndexes().toArray();
      const indexExists = existingIndices.some(idx => idx.name === indexName);

      if (!indexExists) {
        // Cast to any to avoid type conflicts between mongoose and mongodb driver
        await collection.createIndex(indexDef.fields as any, indexDef.options as any);
        console.log(`  ✓ Created index: ${indexName} on ${collectionName}`);
        created.push(indexName);
      } else {
        console.log(`    Index already exists: ${indexName} on ${collectionName}`);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error(`  ✗ Error creating index on ${collectionName}:`, errorMsg);
      errors.push(errorMsg);
    }
  }

  return { created, errors };
}

/**
 * Initialize all collections and indices
 */
export async function initializeDatabase(): Promise<InitializationResult> {
  const result: InitializationResult = {
    success: true,
    collectionsCreated: [],
    indicesCreated: [],
    errors: [],
  };

  try {
    console.log('\n🔧 Initializing MongoDB database...\n');

    // Connect to database
    const connection = await connectDB();
    const db = connection.connection.db;

    if (!db) {
      throw new Error('Database connection not established');
    }

    // Process each collection
    for (const collectionConfig of COLLECTIONS) {
      console.log(`\n📦 Processing collection: ${collectionConfig.name}`);

      try {
        // Ensure collection exists
        const wasCreated = await ensureCollection(db, collectionConfig.name);
        if (wasCreated) {
          result.collectionsCreated.push(collectionConfig.name);
        }

        // Get collection reference
        const collection = db.collection(collectionConfig.name);

        // Create indices
        const { created, errors } = await createIndices(
          collection,
          collectionConfig.name,
          collectionConfig
        );

        // Track created indices
        created.forEach(indexName => {
          result.indicesCreated.push({
            collection: collectionConfig.name,
            index: indexName,
          });
        });

        // Track errors
        errors.forEach(error => {
          result.errors.push({
            collection: collectionConfig.name,
            error,
          });
        });
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        result.errors.push({
          collection: collectionConfig.name,
          error: errorMsg,
        });
        result.success = false;
      }
    }

    // Print summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 Database Initialization Summary');
    console.log('='.repeat(60));
    console.log(`Collections created: ${result.collectionsCreated.length}`);
    console.log(`Indices created: ${result.indicesCreated.length}`);
    console.log(`Errors: ${result.errors.length}`);
    
    if (result.collectionsCreated.length > 0) {
      console.log('\n✓ New collections:');
      result.collectionsCreated.forEach(name => console.log(`  - ${name}`));
    }
    
    if (result.indicesCreated.length > 0) {
      console.log('\n✓ New indices:');
      result.indicesCreated.forEach(({ collection, index }) => {
        console.log(`  - ${collection}.${index}`);
      });
    }
    
    if (result.errors.length > 0) {
      console.log('\n✗ Errors:');
      result.errors.forEach(({ collection, error }) => {
        console.log(`  - ${collection}: ${error}`);
      });
      result.success = false;
    }

    console.log('='.repeat(60) + '\n');

    if (result.success) {
      console.log('✅ Database initialization completed successfully!\n');
    } else {
      console.log('⚠️  Database initialization completed with errors.\n');
    }

    return result;
  } catch (error) {
    console.error('\n❌ Database initialization failed:', error);
    result.success = false;
    result.errors.push({
      collection: 'global',
      error: error instanceof Error ? error.message : String(error),
    });
    return result;
  }
}

/**
 * Drop all collections (useful for testing)
 * WARNING: This will delete all data!
 */
export async function dropAllCollections(): Promise<void> {
  console.log('\n⚠️  Dropping all collections...\n');

  const connection = await connectDB();
  const db = connection.connection.db;

  if (!db) {
    throw new Error('Database connection not established');
  }

  for (const collectionConfig of COLLECTIONS) {
    try {
      const collections = await db.listCollections({ name: collectionConfig.name }).toArray();
      
      if (collections.length > 0) {
        await db.dropCollection(collectionConfig.name);
        console.log(`✓ Dropped collection: ${collectionConfig.name}`);
      }
    } catch (error) {
      console.error(`✗ Error dropping collection ${collectionConfig.name}:`, error);
    }
  }

  console.log('\n✅ All collections dropped.\n');
}

/**
 * Verify database setup
 */
export async function verifyDatabase(): Promise<{
  collections: string[];
  indices: Record<string, string[]>;
}> {
  const connection = await connectDB();
  const db = connection.connection.db;

  if (!db) {
    throw new Error('Database connection not established');
  }

  const result: {
    collections: string[];
    indices: Record<string, string[]>;
  } = {
    collections: [],
    indices: {},
  };

  // List all collections
  const collections = await db.listCollections().toArray();
  result.collections = collections.map(c => c.name);

  // List indices for each collection
  for (const collectionName of result.collections) {
    const collection = db.collection(collectionName);
    const indices = await collection.listIndexes().toArray();
    result.indices[collectionName] = indices.map(idx => idx.name);
  }

  return result;
}
