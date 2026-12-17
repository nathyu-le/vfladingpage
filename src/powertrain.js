// Dimensions are illustrative, in metres. X runs from nose to tail, Y is up.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const pi = Math.PI
const tau = pi * 2
const metal = (color, roughness = 0.3, metalness = 0.86) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
const matrix = new T.Matrix4()
const orientation = new T.Quaternion()
const unit = new T.Vector3(1, 1, 1)
const pos = new T.Vector3()
const rotation = new T.Euler()

// Batch the fixed surfaces of each moving assembly by finish.
function assembly(build) {
  const batches = new Map()
  const place = (geometry, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    orientation.setFromEuler(rotation.set(rx, ry, rz))
    geometry.applyMatrix4(matrix.compose(pos.set(x, y, z), orientation, unit))
    const mesh = geometry.index ? geometry.toNonIndexed() : geometry
    if (!batches.has(mat)) batches.set(mat, [])
    batches.get(mat).push(mesh)
  }
  const box = (mat, x, y, z, w, h, d, r = 0, rz = 0, ry = 0) =>
    place(
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
      mat,
      x,
      y,
      z,
      0,
      ry,
      rz,
    )
  const cyl = (mat, x, y, z, r, length, axis = 'z', sides = 32) =>
    place(
      new T.CylinderGeometry(r, r, length, sides),
      mat,
      x,
      y,
      z,
      axis === 'z' ? pi / 2 : 0,
      0,
      axis === 'x' ? pi / 2 : 0,
    )
  const ring = (mat, x, y, z, r, tube, axis = 'z', segments = 44) =>
    place(
      new T.TorusGeometry(r, tube, 6, segments),
      mat,
      x,
      y,
      z,
      axis === 'y' ? pi / 2 : 0,
      axis === 'x' ? pi / 2 : 0,
    )
  const pipe = (mat, r, points, segments = 24) =>
    place(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((point) => new T.Vector3(...point))),
        segments,
        r,
        5,
      ),
      mat,
      0,
      0,
      0,
    )
  build({ place, box, cyl, ring, pipe })
  const group = new T.Group()
  for (const [mat, geos] of batches) {
    const mesh = new T.Mesh(mergeGeometries(geos), mat)
    group.add(mesh)
    geos.forEach((g) => g.dispose())
  }
  return group
}

export function rollingPlatform() {
  const aluminium = metal(0xa4adbb, 0.27),
    chrome = metal(0xe6ecff, 0.18, 0.93)
  const steel = metal(0x465161, 0.34),
    black = metal(0x151c26, 0.38, 0.63)
  const rubber = metal(0x14161b, 0.65, 0.08),
    tread = metal(0x21232a, 0.63, 0.12)
  const paint = metal(0x1653c8, 0.24, 0.56),
    copper = metal(0xcb5321, 0.28, 0.74)
  const orange = metal(0xfa570c, 0.32, 0.23)
  const cell = metal(0x0b75ae, 0.26, 0.64)
  cell.emissive.set(0x005d99)
  const led = new T.MeshBasicMaterial({ color: 0x87edff })
  const pack = new T.Group()
  const shell = assembly(({ box, cyl }) => {
    box(black, 0, -0.071, 0, 1.98, 0.045, 1.38, 0.02)
    for (const sign of [-1, 1]) {
      box(aluminium, 0, 0.005, sign * 0.685, 1.98, 0.14, 0.036, 0.012)
      box(steel, sign * 0.975, 0, 0, 0.044, 0.145, 1.34, 0.012)
      box(led, 0, 0.069, sign * 0.654, 1.9, 0.008, 0.01)
      for (let i = -7; i <= 7; i++)
        cyl(chrome, i * 0.13, 0.082, sign * 0.686, 0.012, 0.008, 'y', 6)
    }
    box(black, 0, 0.02, 0, 1.94, 0.15, 0.048, 0.008)
    for (let i = -6; i <= 6; i++)
      box(steel, i * 0.146, 0.098, 0, 0.067, 0.013, 0.032)
  })
  pack.add(shell)
  const modules = []
  const module = assembly(({ box, cyl }) => {
    box(steel, 0, 0, 0, 0.263, 0.119, 0.61, 0.013)
    box(cell, 0, 0.032, 0, 0.244, 0.075, 0.59, 0.011)
    for (const side of [-1, 1]) {
      box(led, side * 0.118, 0.07, 0, 0.006, 0.006, 0.56)
      box(chrome, 0, 0.074, side * 0.273, 0.244, 0.008, 0.028)
      box(led, 0, 0.014, side * 0.305, 0.221, 0.039, 0.004)
      cyl(copper, side * 0.09, 0.087, side * 0.27, 0.011, 0.02, 'y', 10)
    }
    for (let i = -7; i <= 7; i++)
      box(i % 3 ? paint : led, 0, 0.07, i * 0.034, 0.217, 0.002, 0.002)
  })
  for (let i = -3; i <= 3; i++)
    for (const s of [-1, 1]) {
      const m = module.clone()
      m.position.set(i * 0.272, 0, s * 0.336)
      modules.push(m)
      pack.add(m)
    }

  const frame = assembly(({ box, cyl, pipe, ring }) => {
    for (const s of [-1, 1]) {
      box(steel, 0, -0.083, s * 0.753, 2.27, 0.135, 0.1, 0.02)
      box(aluminium, 0, -0.026, s * 0.754, 2.25, 0.025, 0.11, 0.006)
      box(chrome, 0, -0.136, s * 0.802, 2.25, 0.013, 0.012)
      for (let i = -7; i <= 7; i++) {
        cyl(black, i * 0.141, -0.083, s * 0.805, 0.027, 0.006)
        cyl(aluminium, i * 0.141, -0.083, s * 0.813, 0.015, 0.016, 'z', 6)
      }
      box(black, s * 1.448, -0.116, 0, 0.842, 0.069, 1.09, 0.026)
      box(steel, s * 1.049, -0.057, 0, 0.09, 0.138, 1.51, 0.012)
      box(aluminium, s * 1.88, -0.055, 0, 0.113, 0.11, 1.13, 0.018)
      box(steel, s * 1.892, -0.035, 0, 0.1, 0.035, 1.34, 0.01)
      for (let j = -4; j <= 4; j++)
        cyl(black, s * 1.937, -0.05, j * 0.115, 0.024, 0.007, 'x', 12)
      for (const k of [-1, 1]) {
        box(steel, s * 1.48, 0.035, k * 0.481, 0.85, 0.1, 0.081, 0.016)
        pipe(aluminium, 0.036, [
          [s * 1.04, 0.05, k * 0.548],
          [s * 1.37, 0.214, k * 0.546],
          [s * 1.58, 0.174, k * 0.564],
          [s * 1.83, 0.046, k * 0.54],
        ])
        pipe(orange, 0.013, [
          [s * 0.91, 0.018, k * 0.49],
          [s * 1.15, 0.126, k * 0.426],
          [s * 1.29, 0.126, k * 0.3],
          [s * 1.39, 0.1, k * 0.24],
        ])
        box(black, s * 1.42, 0.177, k * 0.56, 0.197, 0.12, 0.138, 0.022)
        // Half shafts, upper and lower control arms, coil-overs.
        cyl(chrome, s * 1.42, 0, k * 0.543, 0.033, 0.584)
        for (let i = 0; i < 6; i++)
          cyl(
            rubber,
            s * 1.42,
            0,
            k * (0.394 + i * 0.021),
            0.088 - i * 0.006,
            0.016,
          )
        for (const t of [-1, 1]) {
          pipe(steel, 0.024, [
            [s * 1.42 + t * 0.26, -0.088, k * 0.46],
            [s * 1.42 + t * 0.06, -0.102, k * 0.742],
            [s * 1.42, -0.084, k * 0.813],
          ])
          pipe(aluminium, 0.018, [
            [s * 1.42 + t * 0.154, 0.1, k * 0.48],
            [s * 1.42 + t * 0.08, 0.126, k * 0.632],
            [s * 1.42, 0.088, k * 0.764],
          ])
        }
        cyl(black, s * 1.42, 0, k * 0.779, 0.123, 0.105)
        cyl(aluminium, s * 1.42, 0, k * 0.844, 0.081, 0.059)
        const spring = [
          [0.04, 0.068],
          [0.139, 0.048],
          [0.316, 0.066],
          [0.365, 0.075],
        ]
        cyl(steel, s * 1.42, 0.133, k * 0.666, 0.038, 0.213, 'y')
        cyl(chrome, s * 1.42, 0.29, k * 0.666, 0.021, 0.14, 'y')
        for (const [height, r] of spring)
          cyl(aluminium, s * 1.42, height, k * 0.666, r, 0.027, 'y')
        pipe(
          paint,
          0.011,
          Array.from({ length: 105 }, (_, j) => [
            s * 1.42 + 0.062 * Math.sin((j * tau) / 16),
            0.12 + j * 0.00224,
            k * 0.666 + 0.062 * Math.cos((j * tau) / 16),
          ]),
          144,
        )
        ring(chrome, s * 1.42, 0.351, k * 0.666, 0.065, 0.011, 'y')
        cyl(black, s * 1.42, 0.374, k * 0.666, 0.044, 0.027, 'y', 8)
      }
    }
    for (let i = -2; i <= 2; i++)
      box(steel, i * 0.38, -0.119, 0, 0.067, 0.051, 1.44, 0.01)
    // Rear differential and controller.
    cyl(aluminium, 1.43, 0.036, 0, 0.15, 0.61)
    box(black, 1.43, 0.177, 0, 0.43, 0.127, 0.49, 0.025)
    for (let j = -8; j <= 8; j++)
      box(steel, 1.43, 0.24, j * 0.026, 0.409, 0.018, 0.009)
    for (const k of [-1, 1])
      pipe(orange, 0.015, [
        [1.42, 0.19, k * 0.245],
        [1.302, 0.19, k * 0.33],
        [1.05, 0.029, k * 0.35],
      ])
  })

  const tyre = assembly(({ place, box, cyl, ring, pipe }) => {
    const profile = [
      [0.252, -0.086],
      [0.26, -0.117],
      [0.289, -0.127],
      [0.325, -0.126],
      [0.354, -0.109],
      [0.365, -0.095],
      [0.37, -0.073],
      [0.37, 0.073],
      [0.365, 0.095],
      [0.354, 0.109],
      [0.325, 0.126],
      [0.289, 0.127],
      [0.26, 0.117],
      [0.252, 0.086],
      [0.252, -0.086],
    ]
    place(
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        80,
      ),
      rubber,
      0,
      0,
      0,
      pi / 2,
    )
    for (let i = 0; i < 78; i++) {
      const a = (i * tau) / 78
      for (const band of [-1, 1]) {
        const pt = (t, z, r) => [
          Math.cos(a + t) * r,
          Math.sin(a + t) * r,
          z * band,
        ]
        pipe(
          tread,
          0.004,
          [
            pt(0, 0.109, 0.352),
            pt(0.012, 0.086, 0.367),
            pt(0.025, 0.05, 0.368),
            pt(0.058, 0.014, 0.369),
          ],
          3,
        )
      }
    }
    for (const r of [0.272, 0.281, 0.342]) ring(tread, 0, 0, 0.124, r, 0.0019)
    for (const z of [-0.065, 0, 0.065]) ring(rubber, 0, 0, z, 0.37, 0.003)
    ring(chrome, 0, 0, 0.109, 0.252, 0.007)
    ring(black, 0, 0, 0.095, 0.24, 0.014)
    ring(steel, 0, 0, -0.09, 0.247, 0.009)
    cyl(black, 0, 0, -0.069, 0.24, 0.061)
    cyl(steel, 0, 0, -0.011, 0.184, 0.014)
    for (let j = 0; j < 5; j++)
      ring(aluminium, 0, 0, 0, 0.137 + j * 0.009, 0.002)
    box(paint, 0.142, 0, 0.026, 0.051, 0.175, 0.043, 0.017)
    for (let i = 0; i < 5; i++) {
      let a = (i * tau) / 5
      const point = (r, theta, z) => [
        r * Math.cos(a + theta),
        r * Math.sin(a + theta),
        z,
      ]
      for (const sign of [-1, 1]) {
        const path = [
          point(0.045, sign * 0.22, 0.081),
          point(0.133, sign * 0.19, 0.105),
          point(0.24, sign * 0.316, 0.107),
        ]
        pipe(black, 0.028, path, 9)
        pipe(
          chrome,
          0.009,
          path.map(([x, y, z]) => [x, y, z + 0.023]),
          9,
        )
      }
      cyl(aluminium, ...point(0.039, 0, 0.104), 0.009, 0.022, 'z', 6)
    }
    cyl(black, 0, 0, 0.06, 0.062, 0.078)
    ring(chrome, 0, 0, 0.099, 0.056, 0.003)
    pipe(
      chrome,
      0.003,
      [
        [-0.018, 0.014, 0.102],
        [0, -0.019, 0.103],
        [0.018, 0.014, 0.102],
      ],
      4,
    )
  })
  const wheels = []
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const wheel = tyre.clone()
      wheel.position.set(1.42 * s, 0, 0.84 * k)
      if (k < 0) wheel.rotation.y = pi
      wheels.push(wheel)
    }

  const motor = new T.Group()
  const casing = assembly(({ cyl, ring, box, pipe }) => {
    cyl(steel, 0, 0, -0.152, 0.203, 0.312)
    ring(chrome, 0, 0, 0, 0.192, 0.012)
    for (let i = 0; i < 36; i++) {
      const a = (i * tau) / 36
      box(
        aluminium,
        0.201 * Math.cos(a),
        0.201 * Math.sin(a),
        -0.15,
        0.02,
        0.009,
        0.285,
        0,
        a,
      )
      if (i % 3 === 0)
        cyl(
          black,
          0.192 * Math.cos(a),
          0.192 * Math.sin(a),
          0.009,
          0.009,
          0.021,
          'z',
          6,
        )
    }
    for (let j = -2; j <= 1; j++)
      ring(aluminium, 0, 0, -0.18 + j * 0.045, 0.207, 0.006)
    box(black, 0, 0.199, -0.14, 0.32, 0.09, 0.25, 0.02)
    for (let i = 0; i < 11; i++)
      box(aluminium, 0, 0.244, -0.24 + 0.02 * i, 0.3, 0.015, 0.007)
    for (const h of [0.09, 0.145])
      pipe(orange, 0.012, [
        [0.058, 0.19, -0.251],
        [0.115, 0.224, -0.317],
        [0.228, h, -0.31],
        [0.16, 0.024, -0.153],
      ])
    cyl(black, 0, 0, 0.003, 0.177, 0.01)
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32
      box(
        copper,
        0.142 * Math.cos(a),
        0.142 * Math.sin(a),
        0.026,
        0.049,
        0.022,
        0.055,
        0.005,
        a,
      )
    }
    ring(copper, 0, 0, 0.028, 0.115, 0.006)
  })
  const rotor = assembly(({ cyl, ring, box }) => {
    cyl(chrome, 0, 0, 0, 0.037, 0.432)
    cyl(steel, 0, 0, 0, 0.11, 0.207)
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16
      box(
        copper,
        0.108 * Math.cos(a),
        0.108 * Math.sin(a),
        0,
        0.011,
        0.029,
        0.18,
        0,
        a,
      )
    }
    for (const s of [-1, 1]) {
      ring(aluminium, 0, 0, s * 0.09, 0.109, 0.005)
      cyl(aluminium, 0, 0, s * 0.104, 0.086, 0.017)
      cyl(steel, 0, 0, s * 0.11, 0.056, 0.025)
    }
  })
  const cap = assembly(({ cyl, ring }) => {
    cyl(aluminium, 0, 0, 0, 0.202, 0.033)
    cyl(steel, 0, 0, 0.029, 0.171, 0.046)
    ring(chrome, 0, 0, 0.05, 0.146, 0.009)
    cyl(aluminium, 0, 0, 0.068, 0.086, 0.07)
    cyl(black, 0, 0, 0.103, 0.057, 0.013)
    cyl(chrome, 0, 0, 0.128, 0.033, 0.076)
    for (let i = 0; i < 12; i++)
      cyl(
        black,
        0.186 * Math.cos((i * tau) / 12),
        0.186 * Math.sin((i * tau) / 12),
        0.024,
        0.008,
        0.019,
        'z',
        6,
      )
  })
  motor.add(casing, rotor, cap)
  return { frame, pack, modules, motor, rotor, cap, wheels, cell }
}

// A small high-dynamic-range studio map keeps highlights attached to the metal
// as the viewer moves, with no external scene or texture requests.
function studio(renderer) {
  const w = 384,
    h = 192,
    data = new Float32Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h
      const strip = (a, b, sw, sh) =>
        Math.exp(-(((u - a) / sw) ** 8 + ((v - b) / sh) ** 8))
      const light =
        0.09 +
        0.3 * v +
        5 * strip(0.41, 0.72, 0.18, 0.033) +
        8 * strip(0.15, 0.48, 0.02, 0.22) +
        4 * strip(0.85, 0.56, 0.07, 0.16) +
        3 * strip(0.58, 0.36, 0.14, 0.02)
      data.set([light * 0.89, light * 0.96, light * 1.08, 1], (x + w * y) * 4)
    }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType)
  tex.mapping = T.EquirectangularReflectionMapping
  tex.needsUpdate = true
  const pmrem = new T.PMREMGenerator(renderer)
  const map = pmrem.fromEquirectangular(tex)
  pmrem.dispose()
  tex.dispose()
  return map
}

function keyframes(keys, p) {
  const i = Math.min(keys.length - 2, Math.floor(p))
  const k = p - i
  const f = k * k * (3 - 2 * k)
  return keys[i].map((n, j) => T.MathUtils.lerp(n, keys[i + 1][j], f))
}

export function createPlatform(canvas) {
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  if (!context) return
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  const scene = new T.Scene()
  const env = studio(renderer)
  scene.environment = env.texture
  const camera = new T.PerspectiveCamera(
    (2 * Math.atan(512 / 2976) * 180) / pi,
    1.5,
    0.05,
    60,
  )
  const { frame, pack, modules, motor, rotor, cap, wheels, cell } =
    rollingPlatform()
  scene.add(frame, pack, motor, ...wheels)
  const key = new T.DirectionalLight(0xf5f9ff, 2.5)
  key.position.set(-4, 6, 3)
  const rim = new T.DirectionalLight(0x8ebeff, 3.3)
  rim.position.set(3, 4, -3)
  const fill = new T.HemisphereLight(0xe7f0ff, 0x2b3547, 1)
  const blue = new T.PointLight(0x108bff, 1, 2.6)
  blue.position.set(0, 0.22, 0)
  scene.add(key, rim, fill, blue)
  const focus = new T.Vector3()
  const target = new T.Vector3()
  let width = 0,
    previousPose,
    lastPoint
  // yaw, pitch, distance, look-at point, and vertical optical offset
  const views = [
    [0.754, 0.199, 11.09, 0, 0, 0, 63],
    [0.754, 0.199, 11.09, 0, 0, 0, 161],
    [0.4, 0.86, 6.57, 0.14, 0.69, 0, 0],
    [0.19, 0.27, 3.42, -1.91, 0.978, 0.52, -4],
    [0.48, 0.28, 4.18, 1.382, 0.17, 0.88, 0],
    [0.754, 0.199, 11.09, 0, 0, 0, 63],
  ]
  const poses = [
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
    [0.63, 0.06, 0.1, 0, 0],
    [0.02, 0, 0.44, 1, 0.25],
    [0, 0, 0.56, 0, 0],
    [0, 0, 0, 0, 0],
  ]
  return function render(p, part, size) {
    // The first camera only tracks vertically. Move the existing frame with
    // the shell until we need a new projection, including during reassembly.
    const drop = Math.min(1, p)
    canvas.style.translate =
      '0 ' + (98 * drop * drop * (3 - 2 * drop)) / 10.24 + '%'
    if (p <= 1) p = 0
    else canvas.style.translate = 'none'
    const pixels = Math.round(
      Math.min(1680, size * Math.min(window.devicePixelRatio, 2)),
    )
    if (previousPose === p && width === pixels) return lastPoint
    previousPose = p
    if (pixels && pixels !== width) {
      width = pixels
      renderer.setSize(width, Math.round(width / 1.5), false)
    }
    let [yaw, pitch, d, x, y, z, shift] = keyframes(views, p)
    // Sweep above the battery when crossing from the front to rear axle.
    if (p > 3 && p < 4) {
      const arc = Math.sin(pi * (p - 3)) ** 2
      d += arc * 4.6
      pitch += arc * 0.39
    }
    const [lift, gap, axle, drive, split] = keyframes(poses, p)
    pack.position.y = lift
    modules.forEach((m, i) => {
      m.position.y = gap * (1 + Math.sin(i * 0.44) * 0.7)
      m.position.z = (i % 2 ? 1 : -1) * (0.336 + gap)
    })
    cell.emissiveIntensity = 0.62 + lift * 0.66
    blue.intensity = 0.24 + lift * 0.97
    wheels.forEach((w) => {
      w.position.z = Math.sign(w.position.z) * (0.84 + axle)
      w.rotation.z = axle * 0.75
    })
    motor.position.set(
      -1.42 - 0.37 * drive,
      0.016 + 0.92 * drive,
      0.22 + 0.05 * drive,
    )
    motor.rotation.y = -0.97 * drive
    rotor.position.z = -0.116 + split * 1.6
    rotor.rotation.z = drive * 5
    cap.position.z = 0.074 + split * 2.22
    camera.position.set(
      x - d * Math.sin(yaw) * Math.cos(pitch),
      y + d * Math.sin(pitch),
      z + d * Math.cos(yaw) * Math.cos(pitch),
    )
    camera.lookAt(x, y, z)
    camera.setViewOffset(1536, 1024, -96, -shift, 1536, 1024)
    renderer.render(scene, camera)
    if (part === 2) focus.set(0, lift + 0.16, 0.28)
    else if (part === 3) rotor.getWorldPosition(focus)
    else if (part === 4) focus.set(1.42, 0.26, 0.71)
    else return (lastPoint = null)
    target.copy(focus).project(camera)
    return (lastPoint = [(target.x + 1) * 768, (1 - target.y) * 512])
  }
}
