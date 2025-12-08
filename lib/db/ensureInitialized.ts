/**
 * Database Initialization Helper for API Routes
 * 
 * This helper ensures database initialization happens before API routes execute.
 * It's designed to be called at the start of API route handlers.
 */

import { runStartupTasks } from './startup';

/**
 * Ensure database is initialized before processing API requests
 * This is a no-op if already initialized
 */
export async function ensureDatabaseInitialized(): Promise<void> {
  try {
    await runStartupTasks();
  } catch (error) {
    console.error('Database initialization failed:', error);
    // Don't throw - allow the app to continue even if initialization fails
    // The specific API route will handle database connection errors
  }
}
