/**
 * Error handling utilities for the workflow designer application
 */

// Error types
export enum ErrorType {
  NETWORK = 'NETWORK',
  VALIDATION = 'VALIDATION',
  AUTHORIZATION = 'AUTHORIZATION',
  NOT_FOUND = 'NOT_FOUND',
  SERVER = 'SERVER',
  UNKNOWN = 'UNKNOWN',
}

// Custom error class
export class AppError extends Error {
  type: ErrorType;
  statusCode?: number;
  details?: any;

  constructor(message: string, type: ErrorType = ErrorType.UNKNOWN, statusCode?: number, details?: any) {
    super(message);
    this.name = 'AppError';
    this.type = type;
    this.statusCode = statusCode;
    this.details = details;
  }
}

// Error logger
export class ErrorLogger {
  private static instance: ErrorLogger;
  private logs: Array<{ timestamp: Date; error: Error; context?: any }> = [];

  private constructor() {}

  static getInstance(): ErrorLogger {
    if (!ErrorLogger.instance) {
      ErrorLogger.instance = new ErrorLogger();
    }
    return ErrorLogger.instance;
  }

  log(error: Error, context?: any) {
    const logEntry = {
      timestamp: new Date(),
      error,
      context,
    };

    this.logs.push(logEntry);

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('[ErrorLogger]', {
        message: error.message,
        name: error.name,
        stack: error.stack,
        context,
      });
    }

    // In production, you would send this to a logging service
    // Example: sendToLoggingService(logEntry);
  }

  getLogs() {
    return [...this.logs];
  }

  clearLogs() {
    this.logs = [];
  }
}

// Retry configuration
export interface RetryConfig {
  maxAttempts?: number;
  delayMs?: number;
  backoffMultiplier?: number;
  shouldRetry?: (error: Error, attempt: number) => boolean;
}

const defaultRetryConfig: Required<RetryConfig> = {
  maxAttempts: 3,
  delayMs: 1000,
  backoffMultiplier: 2,
  shouldRetry: (error: Error, attempt: number) => {
    // Retry on network errors and 5xx server errors
    if (error instanceof AppError) {
      return (
        error.type === ErrorType.NETWORK ||
        (error.type === ErrorType.SERVER && (error.statusCode || 0) >= 500)
      );
    }
    return false;
  },
};

// Retry wrapper for async functions
export async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig = {}
): Promise<T> {
  const finalConfig = { ...defaultRetryConfig, ...config };
  let lastError: Error;

  for (let attempt = 1; attempt <= finalConfig.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Check if we should retry
      if (attempt < finalConfig.maxAttempts && finalConfig.shouldRetry(lastError, attempt)) {
        // Calculate delay with exponential backoff
        const delay = finalConfig.delayMs * Math.pow(finalConfig.backoffMultiplier, attempt - 1);
        
        // Log retry attempt
        ErrorLogger.getInstance().log(
          new Error(`Retry attempt ${attempt}/${finalConfig.maxAttempts}`),
          { originalError: lastError, delay }
        );

        // Wait before retrying
        await new Promise((resolve) => setTimeout(resolve, delay));
      } else {
        // Don't retry, throw the error
        throw lastError;
      }
    }
  }

  throw lastError!;
}

// Parse API error response
export async function parseApiError(response: Response): Promise<AppError> {
  let errorMessage = 'An error occurred';
  let errorDetails: any;

  try {
    const data = await response.json();
    errorMessage = data.error || data.message || errorMessage;
    errorDetails = data.details || data;
  } catch {
    // If response is not JSON, use status text
    errorMessage = response.statusText || errorMessage;
  }

  // Determine error type based on status code
  let errorType: ErrorType;
  switch (response.status) {
    case 400:
      errorType = ErrorType.VALIDATION;
      break;
    case 401:
    case 403:
      errorType = ErrorType.AUTHORIZATION;
      break;
    case 404:
      errorType = ErrorType.NOT_FOUND;
      break;
    case 500:
    case 502:
    case 503:
    case 504:
      errorType = ErrorType.SERVER;
      break;
    default:
      errorType = ErrorType.UNKNOWN;
  }

  return new AppError(errorMessage, errorType, response.status, errorDetails);
}

// Fetch wrapper with error handling and retry
export async function fetchWithErrorHandling(
  url: string,
  options?: RequestInit,
  retryConfig?: RetryConfig
): Promise<Response> {
  return withRetry(async () => {
    let response: Response;

    try {
      response = await fetch(url, options);
    } catch (error) {
      // Network error
      const networkError = new AppError(
        'Network error: Unable to connect to server',
        ErrorType.NETWORK
      );
      ErrorLogger.getInstance().log(networkError, { url, options });
      throw networkError;
    }

    // Check if response is ok
    if (!response.ok) {
      const apiError = await parseApiError(response);
      ErrorLogger.getInstance().log(apiError, { url, options, response });
      throw apiError;
    }

    return response;
  }, retryConfig);
}

// User-friendly error messages
export function getUserFriendlyErrorMessage(error: Error): string {
  if (error instanceof AppError) {
    switch (error.type) {
      case ErrorType.NETWORK:
        return 'Unable to connect to the server. Please check your internet connection and try again.';
      case ErrorType.VALIDATION:
        return error.message || 'The data you provided is invalid. Please check your input and try again.';
      case ErrorType.AUTHORIZATION:
        return 'You do not have permission to perform this action.';
      case ErrorType.NOT_FOUND:
        return 'The requested resource was not found.';
      case ErrorType.SERVER:
        return 'A server error occurred. Please try again later.';
      default:
        return error.message || 'An unexpected error occurred. Please try again.';
    }
  }

  return error.message || 'An unexpected error occurred. Please try again.';
}

// Optimistic update rollback helper
export interface OptimisticUpdate<T> {
  previousState: T;
  newState: T;
  rollback: () => void;
}

export function createOptimisticUpdate<T>(
  currentState: T,
  newState: T,
  setState: (state: T) => void
): OptimisticUpdate<T> {
  // Apply optimistic update
  setState(newState);

  return {
    previousState: currentState,
    newState,
    rollback: () => {
      setState(currentState);
    },
  };
}
