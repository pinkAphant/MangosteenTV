import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import Ajv from 'ajv'
import { views, viewBrief, aim } from './views.mjs'
import { recipe, labelBrief } from './schema.mjs'

// The same placement and lens as the stage.
const prop = new Group()
prop.position.set(0.68, 0.72, -0.04)
prop.rotation.y = -0.19
const camera = new PerspectiveCamera(39, 4 / 3, 0.05, 60)

test('Back, top and belly look from their own side with the whole design envelope in frame', () => {
  for (const [view, axis, sign] of [
    ['back', 'z', -1],
    ['top', 'y', 1],
    ['belly', 'y', -1],
  ]) {
    aim(camera, view, prop)
    camera.updateMatrixWorld()
    const eye = prop.worldToLocal(camera.position.clone())
    assert.ok(eye[axis] * sign > 0, view + ' is on the wrong side')
    for (const x of [-0.52, 0.52])
      for (const y of [0, 1.05])
        for (const z of [-0.34, 0.34]) {
          const at = prop.localToWorld(new Vector3(x, y, z)).project(camera)
          assert.ok(Math.abs(at.x) < 1 && Math.abs(at.y) < 1, view + ' crops ' + [x, y, z])
        }
  }
})

test('Top and belly keep the prop square to the picture, left on the left', () => {
  for (const view of ['top', 'belly']) {
    aim(camera, view, prop)
    camera.updateMatrixWorld()
    const [left, right] = [-0.4, 0.4].map((x) => prop.localToWorld(new Vector3(x, 0.5, 0)).project(camera))
    assert.ok(left.x < right.x, view)
    assert.ok(Math.abs(left.y - right.y) < 1e-6, view)
  }
})

test('Height does not push parts past an edge they stand inside', () => {
  for (const view of ['top', 'belly']) {
    aim(camera, view, prop)
    camera.updateMatrixWorld()
    const [low, high] = [0, 1.05].map((y) => prop.localToWorld(new Vector3(0.4, y, 0)).project(camera).x)
    assert.ok(Math.abs(high / low - 1) < 0.1, view + ' stretches by ' + Math.abs(high / low - 1).toFixed(2))
  }
})

test('A stage view after a belly view gets its own lens and upright camera back', () => {
  aim(camera, 'belly', prop)
  assert.equal(aim(camera, 'front', prop), false)
  assert.equal(camera.fov, 39)
  assert.deepEqual(camera.up.toArray(), [0, 1, 0])
})

test('The brief names every picture in the order it is attached', () => {
  const at = views.map((view, i) => viewBrief.indexOf(i + 1 + '. ' + view))
  assert.equal(views.length, 6)
  assert.ok(at.every((n, i) => n >= 0 && (i === 0 || n > at[i - 1])))
})

test('GLM is told the same name limit the schema enforces', () => {
  const sign = new Ajv().compile(recipe.properties.set.properties.sign)
  const longest = Number(labelBrief.match(/\d+/)[0])
  assert.ok(sign('A'.repeat(longest)))
  assert.equal(sign('A'.repeat(longest + 1)), false)
})
