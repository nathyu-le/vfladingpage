import * as T from 'three'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'

// Sample the hand only in its own coordinate system. Rigid wrist movement
// never requires another extraction of the implicit surface.
export function liquidHand(material) {
  const size = 52
  const mesh = new MarchingCubes(size, material, false, false, 26000)
  mesh.isolation = 0
  mesh.frustumCulled = false
  const step = 2 / size
  const { field } = mesh
  // Each phalanx is a tapered capsule. Blend the signed distances at its
  // joints, leaving a sharper crease where two fingers touch.
  function bone([x, y, z], [bx, by, bz], r0, r1, k = 0.045) {
    const u = bx - x,
      v = by - y,
      w = bz - z
    const inv = 1 / Math.max(1e-6, u * u + v * v + w * w)
    const pad = Math.max(r0, r1) + k + 0.075
    const start = (a, b) =>
      Math.max(0, Math.floor((Math.min(a, b) + 1 - pad) / step))
    const end = (a, b) =>
      Math.min(size, Math.ceil((Math.max(a, b) + 1 + pad) / step))
    const x0 = start(x, bx),
      x1 = end(x, bx),
      y0 = start(y, by),
      y1 = end(y, by)
    const z1 = end(z, bz)
    for (let iz = start(z, bz); iz < z1; iz++) {
      const dz = iz * step - 1 - z
      for (let iy = y0; iy < y1; iy++) {
        const dy = iy * step - 1 - y
        let i = iz * size * size + iy * size + x0
        for (let ix = x0; ix < x1; ix++, i++) {
          const dx = ix * step - 1 - x
          const t = Math.min(1, Math.max(0, (dx * u + dy * v + dz * w) * inv))
          const distance = Math.sqrt(
            (dx - u * t) ** 2 + (dy - v * t) ** 2 + (dz - w * t) ** 2,
          )
          const d = r0 + (r1 - r0) * t - distance
          const h = Math.max(0, k - Math.abs(d - field[i]))
          field[i] = Math.max(d, field[i]) + (h * h) / (4 * k)
        }
      }
    }
  }
  let lastGrip = -1
  function pose(open) {
    if (lastGrip === open) return
    lastGrip = open
    field.fill(-1)
    mesh.normal_cache.fill(0)
    bone([0, -0.69, 0], [0, -0.42, 0], 0.227, 0.223, 0.052)
    for (let j = 0; j < 4; j++) {
      const length = [0.93, 1, 0.955, 0.808][j]
      let x = 0.302 - 0.202 * j,
        y = [0, 0.059, 0.009, -0.091][j],
        z = -0.032 * (x / 0.3) ** 2
      let joint = [x, y, z]
      const palm = [x * 0.89, -0.424, z - 0.012]
      let radius = 0.103 * length
      bone([x * 0.39, -0.69, -0.01], palm, 0.157, 0.162, 0.065)
      bone(palm, joint, 0.159, radius * 1.1, 0.041)
      for (let k = 0; k < 3; k++) {
        const angle = T.MathUtils.lerp(
          [-0.475, -1.83, -2.98][k],
          [-0.09, -0.46, -0.74][k],
          open,
        )
        const segment = length * [0.304, 0.212, 0.17][k]
        y += Math.cos(angle) * segment
        z += Math.sin(angle) * segment
        x += open * (x - 0.015) * 0.259
        const next = [x, y, z]
        bone(joint, next, radius, radius * 0.903, 0.02)
        radius *= 0.903
        joint = next
      }
    }
    const thumb = [0.317 + open * 0.184, -0.244, -0.35]
    bone([0.124, -0.62, -0.04], [0.3, -0.42, -0.148], 0.189, 0.17, 0.082)
    bone([0.3, -0.42, -0.148], thumb, 0.161, 0.122, 0.045)
    bone(
      thumb,
      [0.21 + open * 0.48, -0.038, -0.35 - open * 0.032],
      0.124,
      0.103,
      0.039,
    )
    mesh.update()
  }
  pose(0)
  return { mesh, pose }
}

// Both wings are lofted through a bevelled cross section. Each facet
// reflects its own band of the studio when the emblem is lifted.
export function emblem(material) {
  const cross = [
    [0, -0.055],
    [0, 0.012],
    [0.024, 0.046],
    [0.085, 0.058],
    [0.215, 0.019],
    [0.255, 0.024],
    [0.54, 0.091],
    [0.59, 0.093],
    [0.91, 0.014],
    [0.98, 0.006],
    [1, -0.023],
    [1, -0.052],
    [0.93, -0.065],
    [0, -0.055],
  ]
  const geometry = new T.BufferGeometry()
  const points = [],
    faces = []
  for (const side of [-1, 1]) {
    for (let j = 1; j < cross.length; j++) {
      for (let i = 0; i <= 64; i++) {
        const u = 1 - (1 - i / 64) ** 1.45
        const a = points.length / 3
        for (const [w, depth] of [cross[j - 1], cross[j]]) {
          const x =
            0.84 * u -
            0.089 *
              w *
              T.MathUtils.smoothstep(u, 0, 0.18) *
              (1 - T.MathUtils.smoothstep(u, 0.68, 1))
          const y =
            -0.798 +
            0.433 * w +
            u * (1.607 - 0.433 * w) +
            0.052 * (1 - T.MathUtils.smoothstep(u, 0, 0.11)) -
            0.045 * T.MathUtils.smoothstep(u, 0.8, 1)
          points.push(
            side * x,
            y,
            depth * (1 - 0.9 * u ** 5) + 0.045 * Math.sin(Math.PI * u),
          )
        }
        if (i) faces.push(a - 2, a - 1, a, a, a - 1, a + 1)
      }
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}
