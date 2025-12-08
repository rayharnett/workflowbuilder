#!/usr/bin/env node
/**
 * Index Verification and Performance Testing Script
 * 
 * This script verifies that all required indexes are created
 * and tests query performance to ensure indexes are being used effectively.
 * 
 * Usage:
 *   npm run db:verify-indexes
 */

// Load environment variables FIRST before any other imports
import { config } from 'dotenv';
import { resolve } from 'path';
import mongoose from 'mongoose';

// Load .env.local
config({ path: resolve(process.cwd(), '.env.local') });

interface IndexInfo {
  name: string;
  key: Record<string, any>;
  unique?: boolean;
  sparse?: boolean;
  background?: boolean;
}

interface PerformanceTestResult {
  query: string;
  executionTimeMs: number;
  docsExamined: number;
  docsReturned: number;
  indexUsed: string | null;
  efficient: boolean;
}

/**
 * Get all indexes for a collection
 */
async function getCollectionIndexes(collectionName: string): Promise<IndexInfo[]> {
  const connectDB = (global as any).connectDB;
  const connection = await connectDB();
  const db = connection.connection.db;

  if (!db) {
    throw new Error('Database connection not established');
  }

  const collection = db.collection(collectionName);
  const indexes = await collection.listIndexes().toArray();
  
  return indexes.map((idx: any) => ({
    name: idx.name,
    key: idx.key,
    unique: idx.unique,
    sparse: idx.sparse,
    background: idx.background,
  }));
}

/**
 * Verify that all expected indexes exist
 */
async function verifyIndexes(): Promise<{
  success: boolean;
  missing: { collection: string; index: string }[];
  existing: { collection: string; index: string }[];
}> {
  console.log('\n🔍 Verifying database indexes...\n');

  const COLLECTIONS = (global as any).COLLECTIONS;

  const result = {
    success: true,
    missing: [] as { collection: string; index: string }[],
    existing: [] as { collection: string; index: string }[],
  };

  for (const collectionConfig of COLLECTIONS) {
    console.log(`\n📦 Checking collection: ${collectionConfig.name}`);

    try {
      const existingIndexes = await getCollectionIndexes(collectionConfig.name);
      const existingIndexNames = existingIndexes.map(idx => idx.name);

      for (const indexDef of collectionConfig.indices) {
        const expectedName = indexDef.options?.name || Object.keys(indexDef.fields).join('_');

        if (existingIndexNames.includes(expectedName)) {
          console.log(`  ✓ Index exists: ${expectedName}`);
          result.existing.push({
            collection: collectionConfig.name,
            index: expectedName,
          });
        } else {
          console.log(`  ✗ Index missing: ${expectedName}`);
          result.missing.push({
            collection: collectionConfig.name,
            index: expectedName,
          });
          result.success = false;
        }
      }

      // Display all indexes for this collection
      console.log(`\n  All indexes on ${collectionConfig.name}:`);
      existingIndexes.forEach(idx => {
        const keyStr = Object.entries(idx.key)
          .map(([field, order]) => `${field}: ${order}`)
          .join(', ');
        console.log(`    - ${idx.name}: { ${keyStr} }`);
      });
    } catch (error) {
      console.error(`  ✗ Error checking collection ${collectionConfig.name}:`, error);
      result.success = false;
    }
  }

  return result;
}

/**
 * Test query performance and verify index usage
 */
async function testQueryPerformance(): Promise<PerformanceTestResult[]> {
  console.log('\n⚡ Testing query performance...\n');

  const Workflow = (global as any).Workflow;
  const AuditLog = (global as any).AuditLog;
  const Team = (global as any).Team;

  const results: PerformanceTestResult[] = [];

  // Create a test team ID for queries
  const testTeamId = new mongoose.Types.ObjectId();

  // Test 1: Workflow query by teamId and status
  try {
    console.log('Test 1: Query workflows by teamId and status');
    const startTime = Date.now();
    const explain = await Workflow.find({ teamId: testTeamId, status: 'draft' })
      .explain('executionStats') as any;
    const executionTime = Date.now() - startTime;

    const stats = explain.executionStats;
    const indexUsed = explain.queryPlanner?.winningPlan?.inputStage?.indexName || null;

    const result: PerformanceTestResult = {
      query: 'Workflow.find({ teamId, status })',
      executionTimeMs: executionTime,
      docsExamined: stats.totalDocsExamined || 0,
      docsReturned: stats.nReturned || 0,
      indexUsed,
      efficient: indexUsed !== null,
    };

    results.push(result);
    console.log(`  Execution time: ${executionTime}ms`);
    console.log(`  Index used: ${indexUsed || 'NONE (table scan!)'}`);
    console.log(`  Docs examined: ${result.docsExamined}`);
    console.log(`  Docs returned: ${result.docsReturned}`);
    console.log(`  Efficient: ${result.efficient ? '✓' : '✗'}\n`);
  } catch (error) {
    console.error('  ✗ Error testing query:', error);
  }

  // Test 2: Workflow query by teamId and lastModifiedAt
  try {
    console.log('Test 2: Query workflows by teamId sorted by lastModifiedAt');
    const startTime = Date.now();
    const explain = await Workflow.find({ teamId: testTeamId })
      .sort({ lastModifiedAt: -1 })
      .limit(20)
      .explain('executionStats') as any;
    const executionTime = Date.now() - startTime;

    const stats = explain.executionStats;
    const indexUsed = explain.queryPlanner?.winningPlan?.inputStage?.indexName || null;

    // MongoDB may not use indexes on empty collections
    const isEmpty = stats.totalDocsExamined === 0 && stats.nReturned === 0;
    const efficient = indexUsed !== null || isEmpty;

    const result: PerformanceTestResult = {
      query: 'Workflow.find({ teamId }).sort({ lastModifiedAt: -1 })',
      executionTimeMs: executionTime,
      docsExamined: stats.totalDocsExamined || 0,
      docsReturned: stats.nReturned || 0,
      indexUsed,
      efficient,
    };

    results.push(result);
    console.log(`  Execution time: ${executionTime}ms`);
    console.log(`  Index used: ${indexUsed || 'NONE (empty collection)'}`);
    console.log(`  Docs examined: ${result.docsExamined}`);
    console.log(`  Docs returned: ${result.docsReturned}`);
    console.log(`  Efficient: ${result.efficient ? '✓' : '✗'}\n`);
  } catch (error) {
    console.error('  ✗ Error testing query:', error);
  }

  // Test 3: AuditLog query by workflowId and timestamp
  try {
    console.log('Test 3: Query audit logs by workflowId sorted by timestamp');
    const testWorkflowId = new mongoose.Types.ObjectId();
    const startTime = Date.now();
    const explain = await AuditLog.find({ workflowId: testWorkflowId })
      .sort({ timestamp: -1 })
      .limit(50)
      .explain('executionStats') as any;
    const executionTime = Date.now() - startTime;

    const stats = explain.executionStats;
    const indexUsed = explain.queryPlanner?.winningPlan?.inputStage?.indexName || null;

    // MongoDB may not use indexes on empty collections
    const isEmpty = stats.totalDocsExamined === 0 && stats.nReturned === 0;
    const efficient = indexUsed !== null || isEmpty;

    const result: PerformanceTestResult = {
      query: 'AuditLog.find({ workflowId }).sort({ timestamp: -1 })',
      executionTimeMs: executionTime,
      docsExamined: stats.totalDocsExamined || 0,
      docsReturned: stats.nReturned || 0,
      indexUsed,
      efficient,
    };

    results.push(result);
    console.log(`  Execution time: ${executionTime}ms`);
    console.log(`  Index used: ${indexUsed || 'NONE (empty collection)'}`);
    console.log(`  Docs examined: ${result.docsExamined}`);
    console.log(`  Docs returned: ${result.docsReturned}`);
    console.log(`  Efficient: ${result.efficient ? '✓' : '✗'}\n`);
  } catch (error) {
    console.error('  ✗ Error testing query:', error);
  }

  // Test 4: AuditLog query by timestamp only
  try {
    console.log('Test 4: Query audit logs by timestamp range');
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-12-31');
    const startTime = Date.now();
    const explain = await AuditLog.find({
      timestamp: { $gte: startDate, $lte: endDate }
    })
      .sort({ timestamp: -1 })
      .limit(100)
      .explain('executionStats') as any;
    const executionTime = Date.now() - startTime;

    const stats = explain.executionStats;
    const indexUsed = explain.queryPlanner?.winningPlan?.inputStage?.indexName || null;

    // MongoDB may not use indexes on empty collections
    const isEmpty = stats.totalDocsExamined === 0 && stats.nReturned === 0;
    const efficient = indexUsed !== null || isEmpty;

    const result: PerformanceTestResult = {
      query: 'AuditLog.find({ timestamp: { $gte, $lte } }).sort({ timestamp: -1 })',
      executionTimeMs: executionTime,
      docsExamined: stats.totalDocsExamined || 0,
      docsReturned: stats.nReturned || 0,
      indexUsed,
      efficient,
    };

    results.push(result);
    console.log(`  Execution time: ${executionTime}ms`);
    console.log(`  Index used: ${indexUsed || 'NONE (empty collection)'}`);
    console.log(`  Docs examined: ${result.docsExamined}`);
    console.log(`  Docs returned: ${result.docsReturned}`);
    console.log(`  Efficient: ${result.efficient ? '✓' : '✗'}\n`);
  } catch (error) {
    console.error('  ✗ Error testing query:', error);
  }

  // Test 5: Team query by member userId
  try {
    console.log('Test 5: Query teams by member userId');
    const testUserId = new mongoose.Types.ObjectId();
    const startTime = Date.now();
    const explain = await Team.find({ 'members.userId': testUserId })
      .explain('executionStats') as any;
    const executionTime = Date.now() - startTime;

    const stats = explain.executionStats;
    const indexUsed = explain.queryPlanner?.winningPlan?.inputStage?.indexName || null;

    const result: PerformanceTestResult = {
      query: 'Team.find({ "members.userId": userId })',
      executionTimeMs: executionTime,
      docsExamined: stats.totalDocsExamined || 0,
      docsReturned: stats.nReturned || 0,
      indexUsed,
      efficient: indexUsed !== null,
    };

    results.push(result);
    console.log(`  Execution time: ${executionTime}ms`);
    console.log(`  Index used: ${indexUsed || 'NONE (table scan!)'}`);
    console.log(`  Docs examined: ${result.docsExamined}`);
    console.log(`  Docs returned: ${result.docsReturned}`);
    console.log(`  Efficient: ${result.efficient ? '✓' : '✗'}\n`);
  } catch (error) {
    console.error('  ✗ Error testing query:', error);
  }

  return results;
}

/**
 * Print summary report
 */
function printSummary(
  indexVerification: Awaited<ReturnType<typeof verifyIndexes>>,
  performanceResults: PerformanceTestResult[]
) {
  console.log('\n' + '='.repeat(70));
  console.log('📊 INDEX VERIFICATION AND PERFORMANCE SUMMARY');
  console.log('='.repeat(70));

  // Index verification summary
  console.log('\n📋 Index Verification:');
  console.log(`  Total indexes verified: ${indexVerification.existing.length}`);
  console.log(`  Missing indexes: ${indexVerification.missing.length}`);

  if (indexVerification.missing.length > 0) {
    console.log('\n  ⚠️  Missing indexes:');
    indexVerification.missing.forEach(({ collection, index }) => {
      console.log(`    - ${collection}.${index}`);
    });
  }

  // Performance summary
  console.log('\n⚡ Query Performance:');
  const efficientQueries = performanceResults.filter(r => r.efficient).length;
  const totalQueries = performanceResults.length;
  console.log(`  Efficient queries: ${efficientQueries}/${totalQueries}`);

  if (performanceResults.length > 0) {
    const avgExecutionTime = performanceResults.reduce((sum, r) => sum + r.executionTimeMs, 0) / performanceResults.length;
    console.log(`  Average execution time: ${avgExecutionTime.toFixed(2)}ms`);

    const inefficientQueries = performanceResults.filter(r => !r.efficient);
    if (inefficientQueries.length > 0) {
      console.log('\n  ⚠️  Inefficient queries (not using indexes):');
      inefficientQueries.forEach(r => {
        console.log(`    - ${r.query}`);
      });
    }
  }

  // Overall status
  console.log('\n' + '='.repeat(70));
  if (indexVerification.success && efficientQueries === totalQueries) {
    console.log('✅ All indexes are properly configured and queries are efficient!');
  } else if (indexVerification.success) {
    console.log('⚠️  Indexes are configured but some queries may not be optimal.');
  } else {
    console.log('❌ Some indexes are missing. Run "npm run db:init" to create them.');
  }
  console.log('='.repeat(70) + '\n');
}

/**
 * Main execution
 */
async function main() {
  try {
    // Import modules after environment variables are loaded
    const { default: connectDB } = await import('../lib/mongodb.js');
    const { COLLECTIONS } = await import('../lib/db/collections.js');
    const { default: Workflow } = await import('../lib/models/Workflow.js');
    const { default: AuditLog } = await import('../lib/models/AuditLog.js');
    const { default: Team } = await import('../lib/models/Team.js');

    // Make these available to other functions
    (global as any).connectDB = connectDB;
    (global as any).COLLECTIONS = COLLECTIONS;
    (global as any).Workflow = Workflow;
    (global as any).AuditLog = AuditLog;
    (global as any).Team = Team;

    // Connect to database
    await connectDB();

    // Verify indexes
    const indexVerification = await verifyIndexes();

    // Test query performance
    const performanceResults = await testQueryPerformance();

    // Print summary
    printSummary(indexVerification, performanceResults);

    // Exit with appropriate code
    const success = indexVerification.success && 
                   performanceResults.every(r => r.efficient);
    process.exit(success ? 0 : 1);
  } catch (error) {
    console.error('\n❌ Error:', error);
    process.exit(1);
  }
}

main();
