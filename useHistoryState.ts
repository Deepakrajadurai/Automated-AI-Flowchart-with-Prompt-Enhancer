
import { useState, useCallback } from 'react';
import type { FlowchartData } from './types';

type HistoryState = {
  past: FlowchartData[];
  present: FlowchartData | null;
  future: FlowchartData[];
};

type SetStateOptions = {
    commit: boolean;
};

type UseHistoryStateReturn = {
    state: FlowchartData | null;
    setState: (newState: FlowchartData, options?: SetStateOptions) => void;
    resetState: (newState: FlowchartData | null) => void;
    undo: () => void;
    redo: () => void;
    canUndo: boolean;
    canRedo: boolean;
};

export const useHistoryState = (initialState: FlowchartData | null): UseHistoryStateReturn => {
  const [history, setHistory] = useState<HistoryState>({
    past: [],
    present: initialState,
    future: [],
  });

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  const setState = useCallback((newState: FlowchartData, options: SetStateOptions = { commit: true }) => {
    setHistory(currentHistory => {
      const { present } = currentHistory;

      if (!options.commit) {
        return { ...currentHistory, present: newState };
      }

      // Don't create a new history entry if the state is identical
      if (newState === present) {
        return currentHistory;
      }
      return {
        past: present ? [...currentHistory.past, present] : currentHistory.past,
        present: newState,
        future: [],
      };
    });
  }, []);
  
  const resetState = useCallback((newState: FlowchartData | null) => {
      setHistory({
          past: [],
          present: newState,
          future: []
      });
  }, []);

  const undo = useCallback(() => {
    if (!canUndo) return;

    setHistory(currentHistory => {
      const { past, present, future } = currentHistory;
      const previous = past[past.length - 1];
      const newPast = past.slice(0, past.length - 1);
      
      return {
        past: newPast,
        present: previous,
        future: present ? [present, ...future] : future,
      };
    });
  }, [canUndo]);

  const redo = useCallback(() => {
    if (!canRedo) return;

    setHistory(currentHistory => {
      const { past, present, future } = currentHistory;
      const next = future[0];
      const newFuture = future.slice(1);

      return {
        past: present ? [...past, present] : past,
        present: next,
        future: newFuture,
      };
    });
  }, [canRedo]);

  return { state: history.present, setState, resetState, undo, redo, canUndo, canRedo };
};
