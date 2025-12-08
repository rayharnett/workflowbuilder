import { useCallback, useRef, useState } from 'react';
import { produce } from 'immer';
import { Node, Edge, Viewport } from 'reactflow';

interface WorkflowState {
  nodes: Node[];
  edges: Edge[];
  viewport: Viewport;
}

interface HistoryState {
  past: WorkflowState[];
  present: WorkflowState;
  future: WorkflowState[];
}

const MAX_HISTORY_SIZE = 50;

export function useWorkflowHistory(initialState: WorkflowState) {
  const [history, setHistory] = useState<HistoryState>({
    past: [],
    present: initialState,
    future: [],
  });

  // Track if we're in the middle of applying an undo/redo to prevent recording it
  const isApplyingHistory = useRef(false);

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  // Record a new state in history
  const recordState = useCallback((newState: WorkflowState) => {
    // Don't record if we're applying undo/redo
    if (isApplyingHistory.current) {
      return;
    }

    setHistory((current) =>
      produce(current, (draft) => {
        // Add current present to past
        draft.past.push(current.present);

        // Limit past history size
        if (draft.past.length > MAX_HISTORY_SIZE) {
          draft.past.shift();
        }

        // Set new present
        draft.present = newState;

        // Clear future (any new action clears redo stack)
        draft.future = [];
      })
    );
  }, []);

  // Undo action
  const undo = useCallback((): WorkflowState | null => {
    if (!canUndo) {
      return null;
    }

    isApplyingHistory.current = true;

    let previousState: WorkflowState;

    setHistory((current) => {
      const newHistory = produce(current, (draft) => {
        // Get the previous state
        const popped = draft.past.pop();
        if (!popped) return;
        
        previousState = popped;

        // Move current present to future
        draft.future.unshift(current.present);

        // Set previous state as present
        draft.present = previousState;
      });
      
      return newHistory;
    });

    // Reset flag after state update
    setTimeout(() => {
      isApplyingHistory.current = false;
    }, 0);

    return previousState!;
  }, [canUndo]);

  // Redo action
  const redo = useCallback((): WorkflowState | null => {
    if (!canRedo) {
      return null;
    }

    isApplyingHistory.current = true;

    let nextState: WorkflowState;

    setHistory((current) => {
      const newHistory = produce(current, (draft) => {
        // Get the next state
        const shifted = draft.future.shift();
        if (!shifted) return;
        
        nextState = shifted;

        // Move current present to past
        draft.past.push(current.present);

        // Limit past history size
        if (draft.past.length > MAX_HISTORY_SIZE) {
          draft.past.shift();
        }

        // Set next state as present
        draft.present = nextState;
      });
      
      return newHistory;
    });

    // Reset flag after state update
    setTimeout(() => {
      isApplyingHistory.current = false;
    }, 0);

    return nextState!;
  }, [canRedo]);

  // Get current state
  const getCurrentState = useCallback(() => {
    return history.present;
  }, [history.present]);

  // Clear history (useful when loading a new workflow)
  const clearHistory = useCallback((newState: WorkflowState) => {
    setHistory({
      past: [],
      present: newState,
      future: [],
    });
  }, []);

  return {
    canUndo,
    canRedo,
    undo,
    redo,
    recordState,
    getCurrentState,
    clearHistory,
  };
}
