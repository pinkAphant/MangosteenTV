// Every saved draft has one picture per view. GLM receives them in this order.
// The last three look at the prop alone, in its own frame: meters, base at y = 0, +z toward the viewer.
// They stand far back with a long lens, so a tall part inside an edge does not look like it hangs over it.
const shots = {
  front: { shows: 'the full shot' },
  angle: { shows: 'the full shot from an oblique angle' },
  prop: { shows: 'a close-up of the prop alone' },
  back: { shows: 'the prop alone from directly behind', from: [0, 0.525, -17], up: [0, 1, 0] },
  top: { shows: 'the prop alone from directly above, front edge at the bottom', from: [0, 14, 0], up: [0, 0, -1] },
  belly: {
    shows: 'the prop alone from directly below with the pedestal hidden, front edge at the top',
    from: [0, -13, 0],
    up: [0, 0, 1],
  },
}
export const views = Object.keys(shots)
export const propOnly = (view) => view === 'prop' || Boolean(shots[view].from)
export const viewBrief =
  'The attached pictures are your actual rendered work, in this order. ' +
  views.map((view, i) => i + 1 + '. ' + view + ': ' + shots[view].shows).join('. ') +
  '.'

/** Set the lens, then place the camera for a back, top or belly view. Returns false when the stage places it. */
export function aim(camera, view, prop) {
  const { from, up } = shots[view]
  camera.fov = from ? 4 : 39
  camera.updateProjectionMatrix()
  camera.up.set(0, 1, 0)
  if (!from) return false
  prop.updateMatrixWorld()
  const middle = prop.localToWorld(camera.position.clone().set(0, 0.525, 0))
  prop.localToWorld(camera.position.set(...from))
  camera.up.set(...up).transformDirection(prop.matrixWorld)
  camera.lookAt(middle)
  return true
}
