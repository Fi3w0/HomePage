// Tells open live streams that boards, widgets, fronts or settings changed, so
// pages reload their state. `null` means "everything".

export type ChangeListener = (boardId: string | null) => void;

export interface Changes {
  emit(boardId: string | null): void;
  on(listener: ChangeListener): () => void;
}

export function createChanges(): Changes {
  const listeners = new Set<ChangeListener>();
  return {
    emit: (boardId) => {
      for (const l of listeners) l(boardId);
    },
    on: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
