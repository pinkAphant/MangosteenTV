// 55-Bone VRM Character Operator supporting both Tris 4kQ (/tris4kq-8kp.glb, 7,137 tris / ~4k quads!)
// and Teala (/Teala_Rigged.glb), baked to exact [1, 1, 1] SI 1.64m scale and seated at minY = 0.000m.
// Zero-allocation useFrame loop drives idle breathing, head gaze, 30-bone poke_index phalanx curl,
// tip-to-wrist back-projection, torso lean, and analytical law-of-cosines 2-bone arm IK!

import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import {
  aimLimbInWorldOnce,
  applyPokeFingerPose,
  bakeSkinnedSceneHeightUnitScale,
  extractRigBoneCache,
  solveTwoBoneIkZeroAlloc,
  type TactilePokeRequest,
} from '../engine/vrmFingerIk'

export type OperatorModelId = 'tris4kq' | 'teala' | 'off'

// Module-scope scratch vectors/quaternions (0 per-frame heap allocations)
const _shoulderPos = new THREE.Vector3()
const _tipWorldPos = new THREE.Vector3()
const _tipExtraWorld = new THREE.Vector3()
const _tipQuat = new THREE.Quaternion()
const _handWorldPos = new THREE.Vector3()
const _tipOffsetWorld = new THREE.Vector3()
const _desiredTipPos = new THREE.Vector3()
const _desiredWristPos = new THREE.Vector3()
const _poleWorldPos = new THREE.Vector3()
const _btnPos = new THREE.Vector3()
const _btnNormal = new THREE.Vector3()
const _breathEuler = new THREE.Euler()
const _breathQ = new THREE.Quaternion()

function RiggedOperatorInstance({
  url,
  pokeRequest,
}: {
  url: string
  pokeRequest: TactilePokeRequest | null
}) {
  const gltf = useGLTF(url)

  const { scene, rig, floorOffsetY } = useMemo(() => {
    const cloned = cloneSkinned(gltf.scene)

    // Bake unit-box exports (e.g. 1.00m tris4kq-8kp.glb) to 1.64m SI while keeping [1, 1, 1] node scale!
    bakeSkinnedSceneHeightUnitScale(cloned, 1.64)

    const boneCache = extractRigBoneCache(cloned)

    // Relax T-pose / A-pose arms cleanly into a natural standing studio posture in world space
    aimLimbInWorldOnce(
      boneCache.leftUpperArm,
      boneCache.leftLowerArm,
      new THREE.Vector3(0.24, -0.95, 0.14),
      boneCache.restQuats,
    )
    aimLimbInWorldOnce(
      boneCache.leftLowerArm,
      boneCache.leftHand,
      new THREE.Vector3(0.08, -0.86, 0.48),
      boneCache.restQuats,
    )
    aimLimbInWorldOnce(
      boneCache.rightUpperArm,
      boneCache.rightLowerArm,
      new THREE.Vector3(-0.24, -0.95, 0.16),
      boneCache.restQuats,
    )
    aimLimbInWorldOnce(
      boneCache.rightLowerArm,
      boneCache.rightHand,
      new THREE.Vector3(0.06, -0.78, 0.62),
      boneCache.restQuats,
    )

    cloned.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true
        obj.receiveShadow = true
        obj.frustumCulled = false
        // Let clicks pass straight through onto the tabletop remote & console buttons
        obj.raycast = () => {}
      }
    })

    cloned.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(cloned)
    const liftY = Number.isFinite(box.min.y) ? -box.min.y : 0

    return { scene: cloned, rig: boneCache, floorOffsetY: liftY }
  }, [gltf.scene])

  const stateRef = useRef({
    activeSeq: 0,
    u: 1,
    firedMidPress: true,
    targetPos: [0.46, 0.03, 0.28] as [number, number, number],
    targetNormal: [0, 1, 0] as [number, number, number],
    onMidPress: undefined as (() => void) | undefined,
  })

  useEffect(() => {
    if (!pokeRequest) return
    const s = stateRef.current
    if (pokeRequest.seq !== s.activeSeq) {
      s.activeSeq = pokeRequest.seq
      s.u = 0
      s.firedMidPress = false
      s.targetPos = pokeRequest.worldPos
      s.targetNormal = pokeRequest.worldNormal
      s.onMidPress = pokeRequest.onMidPress
    }
  }, [pokeRequest])

  useFrame(({ clock }, dt) => {
    const clamped = Math.min(dt, 0.08)
    const t = clock.elapsedTime
    const s = stateRef.current

    // 1. Subtle idle chest breathing
    if (rig.chest) {
      const rest = rig.restQuats.get(rig.chest)
      if (rest) {
        _breathEuler.set(Math.sin(t * 1.9) * 0.018, 0, 0)
        _breathQ.setFromEuler(_breathEuler)
        rig.chest.quaternion.copy(rest).multiply(_breathQ)
      }
    }

    // 2. Step active poke curve u in [0, 1] over 0.54s
    const isPoking = s.u < 1
    if (isPoking) {
      s.u = Math.min(1, s.u + clamped / 0.54)
      if (!s.firedMidPress && s.u >= 0.48) {
        s.firedMidPress = true
        s.onMidPress?.()
      }
    }

    const ikWeight = isPoking
      ? s.u < 0.24
        ? THREE.MathUtils.smoothstep(s.u, 0, 0.24)
        : s.u > 0.72
          ? 1 - THREE.MathUtils.smoothstep(s.u, 0.72, 1.0)
          : 1.0
      : 0

    // Reset arm/spine/head bones to relaxed rest stance before current frame's IK
    for (const b of [
      rig.spine,
      rig.upperChest,
      rig.head,
      rig.rightShoulder,
      rig.rightUpperArm,
      rig.rightLowerArm,
      rig.rightHand,
    ]) {
      if (b) {
        const rq = rig.restQuats.get(b)
        if (rq) b.quaternion.copy(rq)
      }
    }

    applyPokeFingerPose(rig, ikWeight)

    // 3. Subtle head nod toward button during poke
    if (rig.head) {
      const hRest = rig.restQuats.get(rig.head)
      if (hRest) {
        const pitchDown = ikWeight * 0.28 + Math.sin(t * 0.9) * 0.03
        const yawTurn = ikWeight * (s.targetPos[0] < 0 ? 0.22 : -0.08)
        _breathEuler.set(pitchDown, yawTurn, 0)
        _breathQ.setFromEuler(_breathEuler)
        rig.head.quaternion.copy(hRest).multiply(_breathQ)
      }
    }

    // 4. 3-Phase Fingertip Trajectory + Tip-to-Wrist Back-Projection + Analytical 2-Bone IK
    if (ikWeight > 1e-3 && rig.rightUpperArm && rig.rightLowerArm && rig.rightHand && rig.rightIndexTip) {
      _btnPos.set(s.targetPos[0], s.targetPos[1], s.targetPos[2])
      _btnNormal.set(s.targetNormal[0], s.targetNormal[1], s.targetNormal[2]).normalize()

      let normalLiftM: number
      if (s.u < 0.38) {
        const k = s.u / 0.38
        normalLiftM = THREE.MathUtils.lerp(0.06, 0.003, k * k * (3 - 2 * k))
      } else if (s.u < 0.58) {
        const k = Math.sin(((s.u - 0.38) / 0.2) * Math.PI)
        normalLiftM = 0.003 - k * 0.007
      } else {
        const k = (s.u - 0.58) / 0.42
        normalLiftM = THREE.MathUtils.lerp(0.003, 0.06, k)
      }

      _desiredTipPos.copy(_btnPos).addScaledVector(_btnNormal, normalLiftM)

      // Pre-lean Spine toward low tabletop buttons so arm doesn't hyperextend
      if (rig.spine) {
        rig.rightUpperArm.updateWorldMatrix(true, false)
        rig.rightUpperArm.getWorldPosition(_shoulderPos)
        const reachDist = _shoulderPos.distanceTo(_desiredTipPos)
        if (reachDist > 0.44) {
          const lean = Math.min(0.42, (reachDist - 0.44) * 0.65) * ikWeight
          _breathEuler.set(lean, (_btnPos.x < 0 ? 0.3 : 0.0) * ikWeight, 0)
          _breathQ.setFromEuler(_breathEuler)
          const spRest = rig.restQuats.get(rig.spine)
          if (spRest) rig.spine.quaternion.copy(spRest).multiply(_breathQ)
          rig.spine.updateMatrixWorld(true)
        }
      }

      // Measure world vector (RightHand wrist -> actual index fingertip pad) and back-project wrist target!
      rig.rightHand.updateWorldMatrix(true, true)
      rig.rightHand.getWorldPosition(_handWorldPos)
      rig.rightIndexTip.getWorldPosition(_tipWorldPos)
      rig.rightIndexTip.getWorldQuaternion(_tipQuat)
      _tipExtraWorld.copy(rig.tipExtraLocalFromDistal).applyQuaternion(_tipQuat)
      _tipWorldPos.add(_tipExtraWorld)

      _tipOffsetWorld.subVectors(_tipWorldPos, _handWorldPos)
      _desiredWristPos.subVectors(_desiredTipPos, _tipOffsetWorld)

      // Natural outward-downward elbow pole
      rig.rightUpperArm.getWorldPosition(_poleWorldPos)
      _poleWorldPos.x += 0.32
      _poleWorldPos.y -= 0.36
      _poleWorldPos.z += 0.18

      solveTwoBoneIkZeroAlloc(
        rig.rightUpperArm,
        rig.rightLowerArm,
        rig.rightHand,
        _desiredWristPos,
        _poleWorldPos,
        ikWeight,
      )
    }
  })

  return (
    <group position={[0.56, floorOffsetY, 0.62]} rotation={[0, -2.42, 0]} scale={[1, 1, 1]}>
      <primitive object={scene} />
    </group>
  )
}

export function TealaOperator({
  operatorId,
  pokeRequest,
}: {
  operatorId: OperatorModelId
  pokeRequest: TactilePokeRequest | null
}) {
  if (operatorId === 'off') return null
  const url = operatorId === 'tris4kq' ? '/tris4kq-8kp.glb' : '/Teala_Rigged.glb'
  return <RiggedOperatorInstance key={url} url={url} pokeRequest={pokeRequest} />
}

useGLTF.preload('/tris4kq-8kp.glb')
