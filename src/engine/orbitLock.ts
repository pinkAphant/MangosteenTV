/**
 * Temporarily disables Three.js OrbitControls on pointerdown of an interactive
 * 3D / uikit target and restores it cleanly on window pointerup / pointercancel.
 * Because OrbitControls binds native DOM listeners directly to gl.domElement,
 * R3F e.stopPropagation() alone does not stop camera spin without toggling enabled.
 */
export function lockOrbitUntilPointerUp(controls: unknown): void {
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
