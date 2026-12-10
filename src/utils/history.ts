export interface HistoryState<T> {
  past: T[];
  present: T | null;
  future: T[];
  maxSteps: number;
}

export function createHistoryState<T>(maxSteps: number = 35): HistoryState<T> {
  return {
    past: [],
    present: null,
    future: [],
    maxSteps: Math.max(2, maxSteps),
  };
}

export function pushHistory<T>(state: HistoryState<T>, next: T): HistoryState<T> {
  if (state.present === null) {
    return {
      ...state,
      past: [],
      present: next,
      future: [],
    };
  }

  if (Object.is(state.present, next)) {
    return state;
  }

  const nextPast = [...state.past, state.present];
  const trimmedPast =
    nextPast.length > state.maxSteps ? nextPast.slice(nextPast.length - state.maxSteps) : nextPast;

  return {
    ...state,
    past: trimmedPast,
    present: next,
    future: [],
  };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0 || state.present === null) {
    return state;
  }
  const previous = state.past[state.past.length - 1];
  const remainingPast = state.past.slice(0, -1);
  return {
    ...state,
    past: remainingPast,
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0 || state.present === null) {
    return state;
  }
  const next = state.future[0];
  const remainingFuture = state.future.slice(1);
  return {
    ...state,
    past: [...state.past, state.present],
    present: next,
    future: remainingFuture,
  };
}

export function canUndo<T>(state: HistoryState<T>): boolean {
  return state.past.length > 0;
}

export function canRedo<T>(state: HistoryState<T>): boolean {
  return state.future.length > 0;
}
