// Zero-allocation analytical 2-bone arm IK + world-calibrated 30-bone phalanx finger poser +
// [1, 1, 1] SI bake-scaler for VRM J_Bip_* (tris4kq-8kp.glb) and PascalCase (Teala_Rigged.glb).
// All per-frame scratch vectors/quaternions live at module scope: 0 heap bytes per frame.

import * as THREE from 'three'

export interface TactilePokeRequest {
  seq: number
  worldPos: [number, number, number]
  worldNormal: [number, number, number]
  onMidPress?: () => void
}

const _pRoot = new THREE.Vector3()
const _pMid = new THREE.Vector3()
const _pEnd = new THREE.Vector3()
const _vRootMid = new THREE.Vector3()
const _vMidEnd = new THREE.Vector3()
const _vRootTarget = new THREE.Vector3()
const _vPole = new THREE.Vector3()
const _bendAxis = new THREE.Vector3()
const _curDir = new THREE.Vector3()
const _desiredMidDir = new THREE.Vector3()
const _desiredEndDir = new THREE.Vector3()
const _parentWorldQ = new THREE.Quaternion()
const _rootWorldQ = new THREE.Quaternion()
const _midWorldQ = new THREE.Quaternion()
const _deltaQ = new THREE.Quaternion()
const _targetQ = new THREE.Quaternion()

export function solveTwoBoneIkZeroAlloc(
  rootBone: THREE.Bone,
  midBone: THREE.Bone,
  endBone: THREE.Bone,
  targetWorldPos: THREE.Vector3,
  poleWorldPos: THREE.Vector3,
  weight: number,
): void {
  const w = THREE.MathUtils.clamp(weight, 0, 1)
  if (w <= 1e-4) return

  rootBone.updateWorldMatrix(true, true)
  rootBone.getWorldPosition(_pRoot)
  midBone.getWorldPosition(_pMid)
  endBone.getWorldPosition(_pEnd)

  _vRootMid.subVectors(_pMid, _pRoot)
  _vMidEnd.subVectors(_pEnd, _pMid)
  const len1 = _vRootMid.length()
  const len2 = _vMidEnd.length()
  if (len1 < 1e-5 || len2 < 1e-5) return

  _vRootTarget.subVectors(targetWorldPos, _pRoot)
  const rawDist = _vRootTarget.length()
  if (rawDist < 1e-5) return

  const minReach = Math.abs(len1 - len2) + 1e-4
  const maxReach = (len1 + len2) * 0.998
  const clampedDist = THREE.MathUtils.clamp(rawDist, minReach, maxReach)
  const dirTarget = _vRootTarget.divideScalar(rawDist)

  const cosAlpha = THREE.MathUtils.clamp(
    (len1 * len1 + clampedDist * clampedDist - len2 * len2) / (2 * len1 * clampedDist),
    -1,
    1,
  )
  const alpha = Math.acos(cosAlpha)

  _vPole.subVectors(poleWorldPos, _pRoot)
  _vPole.addScaledVector(dirTarget, -_vPole.dot(dirTarget))
  if (_vPole.lengthSq() < 1e-6) {
    _vPole.set(0, -1, -0.5)
    _vPole.addScaledVector(dirTarget, -_vPole.dot(dirTarget))
  }
  _vPole.normalize()

  _desiredMidDir
    .copy(dirTarget)
    .multiplyScalar(Math.cos(alpha))
    .addScaledVector(_vPole, Math.sin(alpha))
    .normalize()

  _curDir.copy(_vRootMid).divideScalar(len1)
  _deltaQ.setFromUnitVectors(_curDir, _desiredMidDir)

  if (rootBone.parent) {
    rootBone.parent.getWorldQuaternion(_parentWorldQ)
    rootBone.getWorldQuaternion(_rootWorldQ)
    _targetQ.copy(_deltaQ).multiply(_rootWorldQ).premultiply(_parentWorldQ.invert()).normalize()
  } else {
    _targetQ.copy(_deltaQ).multiply(rootBone.quaternion).normalize()
  }
  rootBone.quaternion.slerp(_targetQ, w)
  rootBone.updateMatrixWorld(true)

  midBone.getWorldPosition(_pMid)
  endBone.getWorldPosition(_pEnd)
  _curDir.subVectors(_pEnd, _pMid)
  const curLen2 = _curDir.length()
  if (curLen2 < 1e-5) return
  _curDir.divideScalar(curLen2)

  _desiredEndDir.subVectors(targetWorldPos, _pMid)
  const d2 = _desiredEndDir.length()
  if (d2 < 1e-5) return
  _desiredEndDir.divideScalar(d2)

  if (_curDir.dot(_desiredEndDir) < -0.999) {
    _bendAxis.crossVectors(_desiredMidDir, _vPole).normalize()
    _deltaQ.setFromAxisAngle(_bendAxis, Math.PI)
  } else {
    _deltaQ.setFromUnitVectors(_curDir, _desiredEndDir)
  }

  if (midBone.parent) {
    midBone.parent.getWorldQuaternion(_parentWorldQ)
    midBone.getWorldQuaternion(_midWorldQ)
    _targetQ.copy(_deltaQ).multiply(_midWorldQ).premultiply(_parentWorldQ.invert()).normalize()
  } else {
    _targetQ.copy(_deltaQ).multiply(midBone.quaternion).normalize()
  }
  midBone.quaternion.slerp(_targetQ, w)
  rootBone.updateMatrixWorld(true)
}

/**
 * Bakes a normalized unit-box SkinnedMesh character (e.g. Hyper3D 1.00m tris4kq-8kp.glb)
 * directly to `targetHeightM` (1.64 m) while preserving exact `[1, 1, 1]` scale on every node!
 */
export function bakeSkinnedSceneHeightUnitScale(root: THREE.Object3D, targetHeightM = 1.64): void {
  root.traverse((obj) => {
    obj.scale.set(1, 1, 1)
  })
  root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(root)
  const curH = box.max.y - box.min.y
  if (!Number.isFinite(curH) || curH <= 0.05 || Math.abs(curH - targetHeightM) < 0.12) {
    return
  }
  const s = targetHeightM / curH

  const scaledGeos = new Set<THREE.BufferGeometry>()
  const scaledSkeletons = new Set<THREE.Skeleton>()

  root.traverse((obj) => {
    obj.position.multiplyScalar(s)
    obj.scale.set(1, 1, 1)

    if (obj instanceof THREE.Mesh && obj.geometry && !scaledGeos.has(obj.geometry)) {
      obj.geometry = obj.geometry.clone()
      scaledGeos.add(obj.geometry)
      const pos = obj.geometry.attributes.position
      if (pos) {
        for (let i = 0; i < pos.count; i++) {
          pos.setXYZ(i, pos.getX(i) * s, pos.getY(i) * s, pos.getZ(i) * s)
        }
        pos.needsUpdate = true
        obj.geometry.computeBoundingBox()
        obj.geometry.computeBoundingSphere()
      }
    }

    if (obj instanceof THREE.SkinnedMesh && obj.skeleton && !scaledSkeletons.has(obj.skeleton)) {
      const nextInverses = obj.skeleton.boneInverses.map((inv) => {
        const m = inv.clone()
        m.elements[12] *= s
        m.elements[13] *= s
        m.elements[14] *= s
        return m
      })
      obj.skeleton = new THREE.Skeleton(obj.skeleton.bones, nextInverses)
      scaledSkeletons.add(obj.skeleton)
    }
  })
  root.updateMatrixWorld(true)
}

export interface CalibratedDigitBone {
  bone: THREE.Bone
  curlAxisLocal: THREE.Vector3
}

export interface RigBoneCache {
  hips: THREE.Bone | null
  spine: THREE.Bone | null
  chest: THREE.Bone | null
  upperChest: THREE.Bone | null
  neck: THREE.Bone | null
  head: THREE.Bone | null
  rightShoulder: THREE.Bone | null
  rightUpperArm: THREE.Bone | null
  rightLowerArm: THREE.Bone | null
  rightHand: THREE.Bone | null
  leftUpperArm: THREE.Bone | null
  leftLowerArm: THREE.Bone | null
  leftHand: THREE.Bone | null
  rightIndexTip: THREE.Bone | null
  tipExtraLocalFromDistal: THREE.Vector3
  rightFingers: {
    index: CalibratedDigitBone[]
    middle: CalibratedDigitBone[]
    ring: CalibratedDigitBone[]
    pinky: CalibratedDigitBone[]
    thumb: CalibratedDigitBone[]
  }
  restQuats: Map<THREE.Bone, THREE.Quaternion>
}

/**
 * Rotates a limb bone in world space from its current bind direction `(bone -> child)`
 * toward `desiredWorldDir`, updating `restQuats` cleanly regardless of rig local axes!
 */
export function aimLimbInWorldOnce(
  bone: THREE.Bone | null,
  child: THREE.Bone | null,
  desiredWorldDir: THREE.Vector3,
  restQuats: Map<THREE.Bone, THREE.Quaternion>,
): void {
  if (!bone || !child) return
  bone.updateWorldMatrix(true, true)
  const pA = new THREE.Vector3()
  const pB = new THREE.Vector3()
  bone.getWorldPosition(pA)
  child.getWorldPosition(pB)
  const cur = pB.sub(pA)
  if (cur.lengthSq() < 1e-8) return
  cur.normalize()
  const goal = desiredWorldDir.clone().normalize()
  const dq = new THREE.Quaternion().setFromUnitVectors(cur, goal)
  const wq = new THREE.Quaternion()
  bone.getWorldQuaternion(wq)
  if (bone.parent) {
    const pq = new THREE.Quaternion()
    bone.parent.getWorldQuaternion(pq)
    bone.quaternion.copy(dq.multiply(wq).premultiply(pq.invert()).normalize())
  } else {
    bone.quaternion.copy(dq.multiply(wq).normalize())
  }
  bone.updateMatrixWorld(true)
  restQuats.set(bone, bone.quaternion.clone())
}

export function extractRigBoneCache(root: THREE.Object3D): RigBoneCache {
  const byName = new Map<string, THREE.Bone>()
  const restQuats = new Map<THREE.Bone, THREE.Quaternion>()

  root.traverse((obj) => {
    obj.scale.set(1, 1, 1)
    if (obj instanceof THREE.Bone) {
      byName.set(obj.name, obj)
      restQuats.set(obj, obj.quaternion.clone())
    }
  })

  // Support both VRM J_Bip_* (tris4kq-8kp.glb) and PascalCase VRM (Teala_Rigged.glb)
  const pick = (...names: string[]) => {
    for (const n of names) {
      const hit = byName.get(n)
      if (hit) return hit
    }
    return null
  }

  root.updateMatrixWorld(true)

  const calibrateChain = (
    triples: [string, string][],
    palmInwardWorld: THREE.Vector3,
  ): CalibratedDigitBone[] => {
    const bones = triples
      .map(([a, b]) => pick(a, b))
      .filter((x): x is THREE.Bone => x !== null)
    return bones.map((bone, idx) => {
      const next = bones[idx + 1] ?? null
      const p0 = new THREE.Vector3()
      const p1 = new THREE.Vector3()
      bone.getWorldPosition(p0)
      if (next) {
        next.getWorldPosition(p1)
      } else {
        // Extrapolate along parent -> bone direction
        const par = bone.parent instanceof THREE.Bone ? bone.parent : bone
        par.getWorldPosition(p1)
        p1.subVectors(p0, p1).add(p0)
      }
      const fingerDir = p1.sub(p0)
      if (fingerDir.lengthSq() < 1e-8) fingerDir.set(-1, 0, 0)
      else fingerDir.normalize()

      // Right-hand rule: curlAxis x fingerDir = palmInwardWorld!
      const curlWorld = new THREE.Vector3().crossVectors(fingerDir, palmInwardWorld)
      if (curlWorld.lengthSq() < 1e-6) curlWorld.set(0, 0, 1)
      else curlWorld.normalize()

      const wq = new THREE.Quaternion()
      bone.getWorldQuaternion(wq)
      const curlAxisLocal = curlWorld.applyQuaternion(wq.invert()).normalize()
      return { bone, curlAxisLocal }
    })
  }

  // In T-pose (+Y up, +Z forward, right arm along -X), right palm faces -Y (down) and thumb points +Z
  const palmDown = new THREE.Vector3(0, -1, 0)
  const thumbInward = new THREE.Vector3(-0.35, -0.85, -0.35).normalize()

  const rightIndex = calibrateChain(
    [
      ['J_Bip_R_Index1', 'RightIndexProximal'],
      ['J_Bip_R_Index2', 'RightIndexIntermediate'],
      ['J_Bip_R_Index3', 'RightIndexDistal'],
    ],
    palmDown,
  )

  const explicitTip = pick('RightIndexDistalEnd')
  const indexDistal = pick('J_Bip_R_Index3', 'RightIndexDistal')
  const indexInter = pick('J_Bip_R_Index2', 'RightIndexIntermediate')
  const tipExtraLocalFromDistal = new THREE.Vector3(0, 0.022, 0)
  if (!explicitTip && indexDistal && indexInter) {
    // Measure intermediate->distal segment length to project virtual fingertip pad past J_Bip_R_Index3!
    const pInter = new THREE.Vector3()
    const pDist = new THREE.Vector3()
    indexInter.getWorldPosition(pInter)
    indexDistal.getWorldPosition(pDist)
    const segWorld = pDist.clone().sub(pInter)
    const wq = new THREE.Quaternion()
    indexDistal.getWorldQuaternion(wq)
    tipExtraLocalFromDistal.copy(segWorld.applyQuaternion(wq.invert()).multiplyScalar(0.88))
  } else if (explicitTip) {
    tipExtraLocalFromDistal.set(0, 0, 0)
  }

  return {
    hips: pick('J_Bip_C_Hips', 'Hips'),
    spine: pick('J_Bip_C_Spine', 'Spine'),
    chest: pick('J_Bip_C_Chest', 'Chest'),
    upperChest: pick('J_Bip_C_UpperChest', 'UpperChest'),
    neck: pick('J_Bip_C_Neck', 'Neck'),
    head: pick('J_Bip_C_Head', 'Head'),
    rightShoulder: pick('J_Bip_R_Shoulder', 'RightShoulder'),
    rightUpperArm: pick('J_Bip_R_UpperArm', 'RightUpperArm'),
    rightLowerArm: pick('J_Bip_R_LowerArm', 'RightLowerArm'),
    rightHand: pick('J_Bip_R_Hand', 'RightHand'),
    leftUpperArm: pick('J_Bip_L_UpperArm', 'LeftUpperArm'),
    leftLowerArm: pick('J_Bip_L_LowerArm', 'LeftLowerArm'),
    leftHand: pick('J_Bip_L_Hand', 'LeftHand'),
    rightIndexTip: explicitTip ?? indexDistal,
    tipExtraLocalFromDistal,
    rightFingers: {
      index: rightIndex,
      middle: calibrateChain(
        [
          ['J_Bip_R_Middle1', 'RightMiddleProximal'],
          ['J_Bip_R_Middle2', 'RightMiddleIntermediate'],
          ['J_Bip_R_Middle3', 'RightMiddleDistal'],
        ],
        palmDown,
      ),
      ring: calibrateChain(
        [
          ['J_Bip_R_Ring1', 'RightRingProximal'],
          ['J_Bip_R_Ring2', 'RightRingIntermediate'],
          ['J_Bip_R_Ring3', 'RightRingDistal'],
        ],
        palmDown,
      ),
      pinky: calibrateChain(
        [
          ['J_Bip_R_Little1', 'RightPinkyProximal'],
          ['J_Bip_R_Little2', 'RightPinkyIntermediate'],
          ['J_Bip_R_Little3', 'RightPinkyDistal'],
        ],
        palmDown,
      ),
      thumb: calibrateChain(
        [
          ['J_Bip_R_Thumb1', 'RightThumbProximal'],
          ['J_Bip_R_Thumb2', 'RightThumbIntermediate'],
          ['J_Bip_R_Thumb3', 'RightThumbDistal'],
        ],
        thumbInward,
      ),
    },
    restQuats,
  }
}

const _curlQ = new THREE.Quaternion()

export function applyPokeFingerPose(rig: RigBoneCache, pokeWeight: number): void {
  // Subtle natural finger curl at idle (0.18), sharpening into crisp poke_index at pokeWeight = 1.0!
  const w = THREE.MathUtils.clamp(pokeWeight, 0, 1)
  const applyChain = (
    chain: CalibratedDigitBone[],
    idleCurls: readonly [number, number, number],
    pokeCurls: readonly [number, number, number],
  ) => {
    for (let i = 0; i < chain.length; i++) {
      const { bone, curlAxisLocal } = chain[i]
      const rest = rig.restQuats.get(bone)
      if (!rest) continue
      const angle = THREE.MathUtils.lerp(idleCurls[i] ?? 0.2, pokeCurls[i] ?? 1.0, w)
      _curlQ.setFromAxisAngle(curlAxisLocal, angle)
      bone.quaternion.copy(rest).multiply(_curlQ)
    }
  }

  applyChain(rig.rightFingers.index, [0.18, 0.24, 0.14], [0.04, 0.12, 0.05])
  applyChain(rig.rightFingers.middle, [0.24, 0.32, 0.2], [1.12, 1.28, 0.88])
  applyChain(rig.rightFingers.ring, [0.28, 0.36, 0.24], [1.2, 1.34, 0.92])
  applyChain(rig.rightFingers.pinky, [0.32, 0.4, 0.26], [1.26, 1.38, 0.96])
  applyChain(rig.rightFingers.thumb, [0.16, 0.2, 0.12], [0.42, 0.48, 0.3])
}
