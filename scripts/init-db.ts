#!/usr/bin/env node
/**
 * Database Initialization CLI Script
 * 
 * This script can be run manually to initialize the database,
 * create collections, and set up indices.
 * 
 * Usage:
 *   npm run db:init
 *   npm run db:verify
 *   npm run db:drop (WARNING: deletes all data!)
 */

// Load environment variables FIRST before any other imports
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local
config({ path: resolve(process.cwd(), '.env.local') });

const command = process.argv[2] || 'init';

async function main() {
  // Import after environment variables are loaded
  const { initializeDatabase, verifyDatabase, dropAllCollections } = await import('../lib/db/index.js');

  try {
    switch (command) {
      case 'init':
        console.log('🚀 Starting database initialization...\n');
        const result = await initializeDatabase();
        process.exit(result.success ? 0 : 1);
        break;

      case 'verify':
        console.log('🔍 Verifying database setup...\n');
        const verification = await verifyDatabase();
        
        console.log('📊 Database Status:');
        console.log('='.repeat(60));
        console.log(`\nCollections (${verification.collections.length}):`);
        verification.collections.forEach(name => {
          console.log(`  - ${name}`);
        });
        
        console.log('\nIndices:');
        Object.entries(verification.indices).forEach(([collection, indices]) => {
          console.log(`  ${collection}:`);
          indices.forEach(index => {
            console.log(`    - ${index}`);
          });
        });
        console.log('\n' + '='.repeat(60));
        console.log('✅ Verification complete!\n');
        process.exit(0);
        break;

      case 'drop':
        console.log('⚠️  WARNING: This will delete all data!\n');
        
        // In production, require confirmation
        if (process.env.NODE_ENV === 'production') {
          console.error('❌ Cannot drop collections in production environment!');
          process.exit(1);
        }
        
        await dropAllCollections();
        process.exit(0);
        break;

      default:
        console.error(`Unknown command: ${command}`);
        console.log('\nAvailable commands:');
        console.log('  init   - Initialize database (create collections and indices)');
        console.log('  verify - Verify database setup');
        console.log('  drop   - Drop all collections (WARNING: deletes all data!)');
        process.exit(1);
    }
  } catch (error) {
    console.error('\n❌ Error:', error);
    process.exit(1);
  }
}

main();
