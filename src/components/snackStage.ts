import { Group, Mesh, CylinderGeometry, MeshStandardMaterial } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Snack } from '../engine/emojiStory'

function dispose(group: Group) {
  group.traverse((mesh) => {
    if (mesh instanceof Mesh) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  })
}

export function snackStage(food: Snack[], start: number, repaint: () => void, recipe?: string) {
  const group = new Group()
  const loader = new GLTFLoader()
  const props: { model: Group; heights: number[]; delay: number }[] = []
  let retired = false
  const top = 0.76
  for (const [radius, height, y, color] of [
    [0.19, 0.7, 0.35, 0x513472],
    [0.39, 0.07, 0.035, 0x291d50],
    [food.length === 2 ? 0.81 : 0.47, 0.09, top - 0.045, 0xffbe39],
  ]) {
    const base = new Mesh(new CylinderGeometry(radius, radius, height, 32), new MeshStandardMaterial({ color }))
    base.position.set(0, y, 0.83)
    group.add(base)
  }
  if (recipe) {
    import('./cadProp')
      .then(({ buildProp }) => buildProp(recipe))
      .then((prop) => {
        if (retired) return dispose(prop.model)
        prop.model.position.set(0, top, 0.83)
        prop.model.visible = false
        group.add(prop.model)
        props.push(prop)
        repaint()
      })
      .catch((error) => console.warn('Studio prop failed to load', error))
  } else
    food.forEach((name, i) => {
      loader.load(
        '/snacks/' + name + '.glb',
        ({ scene }) => {
          if (retired) return dispose(scene)
          const prop = scene.getObjectByName(name)!
          const { displayScale, displayCenter, drop } = prop.userData
          if (displayScale && displayCenter) {
            prop.position.fromArray(displayCenter).negate()
            scene.scale.setScalar(displayScale)
          }
          scene.position.set((i - (food.length - 1) / 2) * 0.66, top, 0.83)
          scene.visible = false
          group.add(scene)
          props.push({ model: scene, heights: drop, delay: i * 0.24 })
          repaint()
        },
        undefined,
        (error) => console.warn('Snack failed to load', name, error),
      )
    })
  return {
    group,
    update(time: number) {
      for (const { model, heights, delay } of props) {
        const frame = Math.round((time - start - delay) * 60)
        model.visible = frame >= 0
        if (model.visible) model.position.y = top + heights[Math.min(frame, heights.length - 1)]
      }
    },
    dispose() {
      retired = true
      group.removeFromParent()
      dispose(group)
    },
  }
}
