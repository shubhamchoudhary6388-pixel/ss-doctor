import type { EditorToolId, SelectedObjectKind } from '../types/editor';

export type CanvasGestureState =
  | 'idle'
  | 'creating'
  | 'selecting'
  | 'moving'
  | 'resizing'
  | 'rotating'
  | 'transforming'
  | 'panning'
  | 'brushing'
  | 'erasing';

export interface NormalizedPointerMeta {
  pointerId: number;
  pointerType: 'mouse' | 'touch' | 'pen';
  isPrimary: boolean;
  touchCount: number;
  isSyntheticMouseAfterTouch: boolean;
}

export interface PointerDownDecisionInput {
  tool: EditorToolId;
  brushMode?: 'draw' | 'select';
  isPanningRequested: boolean;
  hasActiveTransform: boolean;
  transformCorner?: string;
  hasTarget: boolean;
  isTargetCropOverlay: boolean;
  targetKind?: SelectedObjectKind | 'arrow' | 'line' | 'circle' | 'sticker' | 'brush' | 'highlight';
  isTargetAlreadyActive: boolean;
  hadActiveSelection: boolean;
  wasTextEditingBeforeDown?: boolean;
}

export interface PointerDownDecision {
  nextState: CanvasGestureState;
  shouldSelectTarget: boolean;
  shouldCreateShape: boolean;
  editExistingText: boolean;
  cancelActiveTextEdit: boolean;
}

const CREATABLE_SHAPE_TOOLS: ReadonlySet<EditorToolId> = new Set([
  'rect',
  'circle',
  'line',
  'arrow',
]);

const REDACTION_DRAW_TOOLS: ReadonlySet<EditorToolId> = new Set([
  'blur',
  'pixelate',
  'mark-sensitive',
]);

export function normalizePointerEvent(
  event: Event | undefined,
  lastTouchTimestampMs: number,
  nowMs: number = Date.now(),
): NormalizedPointerMeta {
  if (!event) {
    return {
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
      touchCount: 0,
      isSyntheticMouseAfterTouch: false,
    };
  }

  // PointerEvent
  if ('pointerId' in event && typeof (event as PointerEvent).pointerId === 'number') {
    const pe = event as PointerEvent;
    const rawType = pe.pointerType;
    const pointerType: 'mouse' | 'touch' | 'pen' =
      rawType === 'touch' ? 'touch' : rawType === 'pen' ? 'pen' : 'mouse';
    return {
      pointerId: pe.pointerId,
      pointerType,
      isPrimary: pe.isPrimary !== false,
      touchCount: pointerType === 'touch' ? 1 : 0,
      isSyntheticMouseAfterTouch: false,
    };
  }

  // TouchEvent fallback
  if ('touches' in event) {
    const te = event as TouchEvent;
    const activeTouches = te.touches?.length ?? 0;
    const firstTouch = te.changedTouches?.[0] || te.touches?.[0];
    return {
      pointerId: firstTouch ? firstTouch.identifier : 1,
      pointerType: 'touch',
      isPrimary: activeTouches <= 1,
      touchCount: activeTouches,
      isSyntheticMouseAfterTouch: false,
    };
  }

  // Plain MouseEvent — suppress compatibility mouse events synthesized right after a touch gesture
  const isSyntheticMouseAfterTouch =
    lastTouchTimestampMs > 0 && nowMs - lastTouchTimestampMs < 700;

  return {
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
    touchCount: 0,
    isSyntheticMouseAfterTouch,
  };
}

export function shouldIgnorePointerStart(
  meta: NormalizedPointerMeta,
  activePointerId: number | null,
): boolean {
  if (!meta.isPrimary) return true;
  if (meta.touchCount > 1) return true;
  if (meta.isSyntheticMouseAfterTouch) return true;
  if (activePointerId !== null && meta.pointerId !== activePointerId) return true;
  return false;
}

export function decidePointerDownGesture(
  input: PointerDownDecisionInput,
): PointerDownDecision {
  const {
    tool,
    brushMode = 'draw',
    isPanningRequested,
    hasActiveTransform,
    transformCorner,
    hasTarget,
    isTargetCropOverlay,
    targetKind,
    isTargetAlreadyActive,
    wasTextEditingBeforeDown = false,
  } = input;

  if (isPanningRequested) {
    return {
      nextState: 'panning',
      shouldSelectTarget: false,
      shouldCreateShape: false,
      editExistingText: false,
      cancelActiveTextEdit: false,
    };
  }

  if (tool === 'eraser') {
    return {
      nextState: 'erasing',
      shouldSelectTarget: false,
      shouldCreateShape: false,
      editExistingText: false,
      cancelActiveTextEdit: false,
    };
  }

  if (tool === 'highlight' || (tool === 'brush' && brushMode === 'draw')) {
    return {
      nextState: 'brushing',
      shouldSelectTarget: false,
      shouldCreateShape: false,
      editExistingText: false,
      cancelActiveTextEdit: false,
    };
  }

  if (tool === 'crop') {
    return {
      nextState: 'transforming',
      shouldSelectTarget: false,
      shouldCreateShape: false,
      editExistingText: false,
      cancelActiveTextEdit: false,
    };
  }

  // Active resize or rotate corner handle always takes priority over creating new objects
  if (hasActiveTransform && !isTargetCropOverlay) {
    const nextState: CanvasGestureState =
      transformCorner === 'mtr' ? 'rotating' : 'resizing';
    return {
      nextState,
      shouldSelectTarget: false,
      shouldCreateShape: false,
      editExistingText: false,
      cancelActiveTextEdit: false,
    };
  }

  // Clicking outside while actively typing inside a text box exits editing without spawning another object
  if (wasTextEditingBeforeDown && (!hasTarget || targetKind !== 'text')) {
    return {
      nextState: 'idle',
      shouldSelectTarget: false,
      shouldCreateShape: false,
      editExistingText: false,
      cancelActiveTextEdit: true,
    };
  }

  if (hasTarget && !isTargetCropOverlay) {
    if (tool === 'select' || (tool === 'brush' && brushMode === 'select')) {
      return {
        nextState: isTargetAlreadyActive ? 'moving' : 'selecting',
        shouldSelectTarget: true,
        shouldCreateShape: false,
        editExistingText: false,
        cancelActiveTextEdit: false,
      };
    }

    if (tool === 'text') {
      if (targetKind === 'text') {
        // Selecting or dragging existing text never creates a duplicate; double-click or Edit button opens typing.
        return {
          nextState: isTargetAlreadyActive ? 'moving' : 'selecting',
          shouldSelectTarget: true,
          shouldCreateShape: false,
          editExistingText: false,
          cancelActiveTextEdit: false,
        };
      }
      // Manual text replacement: allow placing new text directly over a cover shape/brush patch
      return {
        nextState: 'creating',
        shouldSelectTarget: false,
        shouldCreateShape: true,
        editExistingText: false,
        cancelActiveTextEdit: false,
      };
    }

    // Critical anti-duplication rule:
    // Touching any existing shape, arrow, line, text, blur, or sticker while a shape tool is active
    // must select/move/resize that existing object instead of creating a duplicate!
    if (CREATABLE_SHAPE_TOOLS.has(tool)) {
      return {
        nextState: isTargetAlreadyActive ? 'moving' : 'selecting',
        shouldSelectTarget: true,
        shouldCreateShape: false,
        editExistingText: false,
        cancelActiveTextEdit: false,
      };
    }

    if (REDACTION_DRAW_TOOLS.has(tool)) {
      if (
        targetKind === 'blur' ||
        targetKind === 'pixelate' ||
        isTargetAlreadyActive
      ) {
        return {
          nextState: isTargetAlreadyActive ? 'moving' : 'selecting',
          shouldSelectTarget: true,
          shouldCreateShape: false,
          editExistingText: false,
          cancelActiveTextEdit: false,
        };
      }
    }
  }

  // Empty canvas hit (no target and no active handle)
  if (tool === 'select' || (tool === 'brush' && brushMode === 'select')) {
    return {
      nextState: 'idle',
      shouldSelectTarget: false,
      shouldCreateShape: false,
      editExistingText: false,
      cancelActiveTextEdit: false,
    };
  }

  if (
    tool === 'text' ||
    CREATABLE_SHAPE_TOOLS.has(tool) ||
    REDACTION_DRAW_TOOLS.has(tool)
  ) {
    return {
      nextState: 'creating',
      shouldSelectTarget: false,
      shouldCreateShape: true,
      editExistingText: false,
      cancelActiveTextEdit: false,
    };
  }

  return {
    nextState: 'idle',
    shouldSelectTarget: false,
    shouldCreateShape: false,
    editExistingText: false,
    cancelActiveTextEdit: false,
  };
}

export interface CreationFinalizeInput {
  dragWidth: number;
  dragHeight: number;
  hadActiveSelectionBeforeGesture: boolean;
  wasCancelled: boolean;
  minDragThreshold?: number;
}

export type CreationFinalizeOutcome =
  | 'cancel-and-discard'
  | 'deselect-instead-of-duplicate'
  | 'commit-default-shape'
  | 'commit-dragged-shape';

/**
 * Determines how a completed shape/redaction creation gesture should finalize on pointerup.
 * Prevents stray taps while an object is selected from spawning accidental duplicates.
 */
export function resolveShapeCreationOnRelease(
  input: CreationFinalizeInput,
): CreationFinalizeOutcome {
  const threshold = input.minDragThreshold ?? 8;
  if (input.wasCancelled) {
    return 'cancel-and-discard';
  }
  const isSmallTap = input.dragWidth < threshold && input.dragHeight < threshold;
  if (isSmallTap) {
    if (input.hadActiveSelectionBeforeGesture) {
      return 'deselect-instead-of-duplicate';
    }
    return 'commit-default-shape';
  }
  return 'commit-dragged-shape';
}
