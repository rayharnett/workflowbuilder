/**
 * Application Startup Script
 * 
 * This module is called during application initialization to set up
 * the database and perform any necessary startup tasks.
 */

import { initializeDatabase } from './initializeDatabase';

let isInitialized = false;
let initializationPromise: Promise<void> | null = null;

/**
 * Run startup tasks
 * This function is idempotent - it will only run once even if called multiple times
 */
export async function runStartupTasks(): Promise<void> {
  // If already initialized, return immediately
  if (isInitialized) {
    return;
  }

  // If initialization is in progress, wait for it
  if (initializationPromise) {
    return initializationPromise;
  }

  // Start initialization
  initializationPromise = (async () => {
    try {
      // Skip initialization in test environment unless explicitly enabled
      if (process.env.NODE_ENV === 'test' && !process.env.INIT_DB_IN_TESTS) {
        console.log('⏭️  Skipping database initialization in test environment');
        isInitialized = true;
        return;
      }

      // Initialize database
      const result = await initializeDatabase();

      if (!result.success) {
        console.warn('⚠️  Database initialization completed with errors');
        // Don't throw - allow app to continue even if some indices fail
      }

      isInitialized = true;
    } catch (error) {
      console.error('❌ Startup tasks failed:', error);
      // Reset so it can be retried
      initializationPromise = null;
      throw error;
    }
  })();

  return initializationPromise;
}

/**
 * Reset initialization state (useful for testing)
 */
export function resetInitialization(): void {
  isInitialized = false;
  initializationPromise = null;
}

/**
 * Check if startup tasks have been completed
 */
export function isStartupComplete(): boolean {
  return isInitialized;
}
