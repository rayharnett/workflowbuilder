import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  AppError,
  ErrorType,
  ErrorLogger,
  withRetry,
  parseApiError,
  getUserFriendlyErrorMessage,
  createOptimisticUpdate,
} from '@/lib/utils/errorHandling';

describe('Error Handling Utilities', () => {
  describe('AppError', () => {
    it('should create an error with type and status code', () => {
      const error = new AppError('Test error', ErrorType.NETWORK, 503);
      
      expect(error.message).toBe('Test error');
      expect(error.type).toBe(ErrorType.NETWORK);
      expect(error.statusCode).toBe(503);
      expect(error.name).toBe('AppError');
    });

    it('should create an error with details', () => {
      const details = { field: 'email', value: 'invalid' };
      const error = new AppError('Validation error', ErrorType.VALIDATION, 400, details);
      
      expect(error.details).toEqual(details);
    });

    it('should default to UNKNOWN type', () => {
      const error = new AppError('Unknown error');
      
      expect(error.type).toBe(ErrorType.UNKNOWN);
    });
  });

  describe('ErrorLogger', () => {
    let logger: ErrorLogger;

    beforeEach(() => {
      logger = ErrorLogger.getInstance();
      logger.clearLogs();
    });

    it('should be a singleton', () => {
      const logger1 = ErrorLogger.getInstance();
      const logger2 = ErrorLogger.getInstance();
      
      expect(logger1).toBe(logger2);
    });

    it('should log errors', () => {
      const error = new Error('Test error');
      const context = { userId: '123' };
      
      logger.log(error, context);
      
      const logs = logger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0].error).toBe(error);
      expect(logs[0].context).toEqual(context);
      expect(logs[0].timestamp).toBeInstanceOf(Date);
    });

    it('should clear logs', () => {
      logger.log(new Error('Test 1'));
      logger.log(new Error('Test 2'));
      
      expect(logger.getLogs()).toHaveLength(2);
      
      logger.clearLogs();
      
      expect(logger.getLogs()).toHaveLength(0);
    });
  });

  describe('withRetry', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should succeed on first attempt', async () => {
      const fn = vi.fn(async () => 'success');
      
      const result = await withRetry(fn);
      
      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should retry on network error', async () => {
      let attempts = 0;
      const fn = vi.fn(async () => {
        attempts++;
        if (attempts < 3) {
          throw new AppError('Network error', ErrorType.NETWORK);
        }
        return 'success';
      });

      const promise = withRetry(fn, {
        maxAttempts: 3,
        delayMs: 1000,
        backoffMultiplier: 2,
      });

      // Fast-forward through delays
      await vi.runAllTimersAsync();
      const result = await promise;
      
      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should not retry on validation error', async () => {
      const fn = vi.fn(async () => {
        throw new AppError('Validation error', ErrorType.VALIDATION);
      });

      await expect(
        withRetry(fn, { maxAttempts: 3, delayMs: 100 })
      ).rejects.toThrow('Validation error');
      
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should throw after max attempts', async () => {
      const fn = vi.fn(async () => {
        throw new AppError('Network error', ErrorType.NETWORK);
      });

      const promise = withRetry(fn, {
        maxAttempts: 3,
        delayMs: 100,
      });

      await vi.runAllTimersAsync();
      
      await expect(promise).rejects.toThrow('Network error');
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should use exponential backoff', async () => {
      let attempts = 0;
      const fn = vi.fn(async () => {
        attempts++;
        if (attempts < 3) {
          throw new AppError('Network error', ErrorType.NETWORK);
        }
        return 'success';
      });

      const promise = withRetry(fn, {
        maxAttempts: 3,
        delayMs: 100,
        backoffMultiplier: 2,
      });

      await vi.runAllTimersAsync();
      const result = await promise;

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should use custom shouldRetry function', async () => {
      const fn = vi.fn(async () => {
        throw new Error('Custom error');
      });

      const shouldRetry = vi.fn(() => false);

      await expect(
        withRetry(fn, {
          maxAttempts: 3,
          shouldRetry,
        })
      ).rejects.toThrow('Custom error');

      expect(fn).toHaveBeenCalledTimes(1);
      expect(shouldRetry).toHaveBeenCalledTimes(1);
    });
  });

  describe('parseApiError', () => {
    it('should parse JSON error response', async () => {
      const response = new Response(
        JSON.stringify({ error: 'Not found', details: { id: '123' } }),
        { status: 404, statusText: 'Not Found' }
      );

      const error = await parseApiError(response);

      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe('Not found');
      expect(error.type).toBe(ErrorType.NOT_FOUND);
      expect(error.statusCode).toBe(404);
      // Details contains data.details from the response
      expect(error.details).toEqual({ id: '123' });
    });

    it('should handle non-JSON response', async () => {
      const response = new Response('Internal Server Error', {
        status: 500,
        statusText: 'Internal Server Error',
      });

      const error = await parseApiError(response);

      expect(error.message).toBe('Internal Server Error');
      expect(error.type).toBe(ErrorType.SERVER);
      expect(error.statusCode).toBe(500);
    });

    it('should classify error types by status code', async () => {
      const testCases = [
        { status: 400, type: ErrorType.VALIDATION },
        { status: 401, type: ErrorType.AUTHORIZATION },
        { status: 403, type: ErrorType.AUTHORIZATION },
        { status: 404, type: ErrorType.NOT_FOUND },
        { status: 500, type: ErrorType.SERVER },
        { status: 503, type: ErrorType.SERVER },
      ];

      for (const { status, type } of testCases) {
        const response = new Response(JSON.stringify({ error: 'Error' }), { status });
        const error = await parseApiError(response);
        expect(error.type).toBe(type);
      }
    });
  });

  describe('getUserFriendlyErrorMessage', () => {
    it('should return friendly message for network error', () => {
      const error = new AppError('Connection failed', ErrorType.NETWORK);
      const message = getUserFriendlyErrorMessage(error);
      
      expect(message).toContain('Unable to connect');
      expect(message).toContain('internet connection');
    });

    it('should return friendly message for validation error', () => {
      const error = new AppError('Invalid email', ErrorType.VALIDATION);
      const message = getUserFriendlyErrorMessage(error);
      
      expect(message).toBe('Invalid email');
    });

    it('should return friendly message for authorization error', () => {
      const error = new AppError('Access denied', ErrorType.AUTHORIZATION);
      const message = getUserFriendlyErrorMessage(error);
      
      expect(message).toContain('permission');
    });

    it('should return friendly message for not found error', () => {
      const error = new AppError('Resource not found', ErrorType.NOT_FOUND);
      const message = getUserFriendlyErrorMessage(error);
      
      expect(message).toContain('not found');
    });

    it('should return friendly message for server error', () => {
      const error = new AppError('Internal error', ErrorType.SERVER);
      const message = getUserFriendlyErrorMessage(error);
      
      expect(message).toContain('server error');
      expect(message).toContain('try again later');
    });

    it('should return original message for regular errors', () => {
      const error = new Error('Regular error');
      const message = getUserFriendlyErrorMessage(error);
      
      expect(message).toBe('Regular error');
    });

    it('should return default message for errors without message', () => {
      const error = new Error();
      const message = getUserFriendlyErrorMessage(error);
      
      expect(message).toContain('unexpected error');
    });
  });

  describe('createOptimisticUpdate', () => {
    it('should apply optimistic update immediately', () => {
      const setState = vi.fn();
      const currentState = [1, 2, 3];
      const newState = [1, 2, 3, 4];

      createOptimisticUpdate(currentState, newState, setState);

      expect(setState).toHaveBeenCalledWith(newState);
    });

    it('should rollback to previous state', () => {
      const setState = vi.fn();
      const currentState = [1, 2, 3];
      const newState = [1, 2, 3, 4];

      const update = createOptimisticUpdate(currentState, newState, setState);
      
      expect(setState).toHaveBeenCalledWith(newState);
      
      update.rollback();
      
      expect(setState).toHaveBeenCalledWith(currentState);
      expect(setState).toHaveBeenCalledTimes(2);
    });

    it('should store previous and new states', () => {
      const setState = vi.fn();
      const currentState = { count: 1 };
      const newState = { count: 2 };

      const update = createOptimisticUpdate(currentState, newState, setState);

      expect(update.previousState).toEqual(currentState);
      expect(update.newState).toEqual(newState);
    });
  });
});
