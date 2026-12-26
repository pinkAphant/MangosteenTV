export interface PointerLikeEvent {
  button?: number
  nativeEvent?: unknown
}

/** True strictly for primary pointer (left mouse / 1-finger tap, button === 0). */
export function isPrimaryPointer(e?: PointerLikeEvent | null): boolean {
  if (!e) return true
  const nativeBtn =
    typeof e.nativeEvent === 'object' && e.nativeEvent !== null && 'button' in e.nativeEvent
      ? (e.nativeEvent as { button?: number }).button
      : undefined
  const btn = nativeBtn ?? e.button ?? 0
  return btn === 0
}

/**
 * Temporarily disables Three.js OrbitControls on primary pointerdown of an interactive
 * 3D / uikit target and restores it cleanly on window pointerup / pointercancel.
 * Non-primary buttons (macOS 2-finger trackpad right-click pan = 2, middle-mouse = 1)
 * pass straight through to OrbitControls untouched.
 */
export function lockOrbitUntilPointerUp(controls: unknown, e?: PointerLikeEvent | null): void {
  if (!isPrimaryPointer(e)) return
  const ctrl = controls as { enabled?: boolean } | null
  if (!ctrl || ctrl.enabled !== true) return
  ctrl.enabled = false

  const unlock = (ev: PointerEvent) => {
    ctrl.enabled = !ev.shiftKey
    window.removeEventListener('pointerup', unlock)
    window.removeEventListener('pointercancel', unlock)
  }

  window.addEventListener('pointerup', unlock)
  window.addEventListener('pointercancel', unlock)
}
