import { useState, useCallback } from 'react';
import {
  fetchWithErrorHandling,
  RetryConfig,
  AppError,
  ErrorLogger,
  createOptimisticUpdate,
  OptimisticUpdate,
} from '@/lib/utils/errorHandling';

interface UseApiCallOptions<T> {
  onSuccess?: (data: T) => void;
  onError?: (error: AppError) => void;
  retryConfig?: RetryConfig;
  optimisticUpdate?: {
    currentState: any;
    newState: any;
    setState: (state: any) => void;
  };
}

interface UseApiCallResult<T> {
  data: T | null;
  loading: boolean;
  error: AppError | null;
  execute: (url: string, options?: RequestInit) => Promise<T | null>;
  reset: () => void;
}

/**
 * Custom hook for making API calls with error handling, retry logic, and optimistic updates
 */
export function useApiCall<T = any>(options: UseApiCallOptions<T> = {}): UseApiCallResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const [optimisticUpdateRef, setOptimisticUpdateRef] = useState<OptimisticUpdate<any> | null>(null);

  const execute = useCallback(
    async (url: string, requestOptions?: RequestInit): Promise<T | null> => {
      setLoading(true);
      setError(null);

      let optimisticUpdate: OptimisticUpdate<any> | null = null;

      try {
        // Apply optimistic update if provided
        if (options.optimisticUpdate) {
          optimisticUpdate = createOptimisticUpdate(
            options.optimisticUpdate.currentState,
            options.optimisticUpdate.newState,
            options.optimisticUpdate.setState
          );
          setOptimisticUpdateRef(optimisticUpdate);
        }

        // Make API call with retry logic
        const response = await fetchWithErrorHandling(url, requestOptions, options.retryConfig);

        // Parse response
        const responseData = await response.json();
        setData(responseData);

        // Clear optimistic update reference on success
        setOptimisticUpdateRef(null);

        // Call success callback
        if (options.onSuccess) {
          options.onSuccess(responseData);
        }

        return responseData;
      } catch (err) {
        const appError = err instanceof AppError ? err : new AppError(String(err));

        // Rollback optimistic update on error
        if (optimisticUpdate) {
          optimisticUpdate.rollback();
          setOptimisticUpdateRef(null);
        }

        // Log error
        ErrorLogger.getInstance().log(appError, { url, requestOptions });

        setError(appError);

        // Call error callback
        if (options.onError) {
          options.onError(appError);
        }

        return null;
      } finally {
        setLoading(false);
      }
    },
    [options]
  );

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
    setOptimisticUpdateRef(null);
  }, []);

  return {
    data,
    loading,
    error,
    execute,
    reset,
  };
}

/**
 * Hook for making GET requests
 */
export function useGet<T = any>(url: string, options: UseApiCallOptions<T> = {}) {
  const apiCall = useApiCall<T>(options);

  const fetch = useCallback(() => {
    return apiCall.execute(url, { method: 'GET' });
  }, [url, apiCall]);

  return {
    ...apiCall,
    fetch,
  };
}

/**
 * Hook for making POST requests
 */
export function usePost<T = any>(url: string, options: UseApiCallOptions<T> = {}) {
  const apiCall = useApiCall<T>(options);

  const post = useCallback(
    (body: any) => {
      return apiCall.execute(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
    },
    [url, apiCall]
  );

  return {
    ...apiCall,
    post,
  };
}

/**
 * Hook for making PUT requests
 */
export function usePut<T = any>(url: string, options: UseApiCallOptions<T> = {}) {
  const apiCall = useApiCall<T>(options);

  const put = useCallback(
    (body: any) => {
      return apiCall.execute(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
    },
    [url, apiCall]
  );

  return {
    ...apiCall,
    put,
  };
}

/**
 * Hook for making DELETE requests
 */
export function useDelete<T = any>(url: string, options: UseApiCallOptions<T> = {}) {
  const apiCall = useApiCall<T>(options);

  const del = useCallback(() => {
    return apiCall.execute(url, { method: 'DELETE' });
  }, [url, apiCall]);

  return {
    ...apiCall,
    delete: del,
  };
}
