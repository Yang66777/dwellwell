import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, BoxGeometry, Mesh, Vector3 } from 'three'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'
import { Resident } from '../src/resident.ts'

test('FBX 住户按到呼叫器，暂停时保持姿态，确认后收手且脚底不移动', () => {
  const bytes = readFileSync(new URL('../public/models/resident.fbx', import.meta.url))
  const model = new FBXLoader().parse(Uint8Array.from(bytes).buffer, '')
  // Dimensions and centre match CallButton in scripts/house_blender.py.
  const button = new Mesh(new BoxGeometry(.061, .137, .137))
  button.position.set(1.857, 1.20, -2.18)
  const resident = new Resident(model, button)
  const face = new Box3().setFromObject(button).max.x
  const arm = resident.getObjectByName('RightForearm')
  const vertices = arm.geometry.getAttribute('position')
  const hand = () => {
    resident.updateMatrixWorld(true)
    return new Box3().setFromObject(arm, true)
  }
  const rest = hand()
  const soles = new Box3().setFromObject(resident).min.y
  assert.ok(Math.abs(soles - .161) < .0001)
  assert.ok(rest.min.x > face + .2)
  for (let i = 1; i <= 65; ++i) {
    resident.updatePose(true, 1/60, i/60)
    assert.ok(hand().min.x > face - .001, '手指穿过按钮')
  }
  const pressed = hand()
  assert.ok(Math.abs(pressed.min.x - face) < .001)
  const tip = new Vector3()
  let touched = false
  for (let i = 0; i < vertices.count; ++i) {
    tip.fromBufferAttribute(vertices, i).applyMatrix4(arm.matrixWorld)
    if (Math.abs(tip.x - face) < .001 && Math.abs(tip.y - 1.2) < .01 && Math.abs(tip.z + 2.18) < .01) touched = true
  }
  assert.ok(touched)
  resident.updatePose(false, 0, 65/60)
  assert.ok(hand().equals(pressed))
  for (let i = 0; i < 60; ++i) resident.updatePose(false, 1/60, 2 + i/60)
  assert.ok(hand().equals(rest))
  assert.equal(new Box3().setFromObject(resident).min.y, soles)
})
