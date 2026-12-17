import * as T from 'three'
import { emblem, liquidHand } from './sculpt.js'
import { rollingPlatform } from './powertrain.js'

const { sin, cos, PI, exp, sqrt } = Math
const tau = 2 * PI
const ease = (t, a, b) => T.MathUtils.smoothstep(t, a, b)
const gauss = (x) => exp(-x * x)
const random = (i) =>
  T.MathUtils.euclideanModulo(sin(i * 825.237 + 36) * 13921, 1)
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)

// Directional studio reflections. The vector is evaluated per fragment so the
// light bands bend around the fingers, crest and bevels as their normals move.
function chrome(light, silver = 0) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { light, silver: { value: silver } },
    vertexShader: `
      varying vec3 vNormal, vWorld;
      void main(){
        vec4 p=vec4(position,1.);
        vec3 n=normal;
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
          mat3 m=mat3(instanceMatrix);
          n=m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
        #endif
        vNormal=normalMatrix*n;
        vec4 world=modelMatrix*p;
        vWorld=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }
    `,
    fragmentShader: `
      varying vec3 vNormal, vWorld;
      uniform vec2 light;
      uniform float silver;
      float soft(float d,float w){return exp(-d*d/(w*w));}
      void main(){
        if(vWorld.y<0.) discard;
        vec3 n=normalize(vNormal);
        vec3 ray=reflect(vec3(0.,0.,-1.),n);
        float edge=pow(1.-abs(n.z),3.);
        float v=ray.y+.11*ray.x+.045*vWorld.x+.08*light.y;
        float u=ray.x-.14*ray.z-.12*light.x;
        float ceiling=soft(v-.59,.28);
        float band=soft(v-.6,.045)+.55*soft(v-.51,.018);
        float rim=soft(u+.82,.073)+.85*soft(u-.87,.05);
        float flash=soft(u-.23,.36)*soft(v-.84,.135);
        float bounce=soft(v+.45,.15)*(.52+.48*ray.z);
        vec3 col=vec3(.014,.026,.05)+vec3(.07,.16,.27)*ceiling;
        col+=vec3(.35,.6,1.)*(.82*soft(v+.02,.04)+.88*bounce+.5*soft(u+.62,.018));
        col+=vec3(.88,.94,1.)*(band+rim+.85*flash+.26*soft(v+.83,.055));
        col+=silver*(vec3(.14,.18,.24)+.46*soft(v+.24,.24)+.41*soft(v-.21,.21));
        col+=vec3(.49,.73,.98)*edge;
        col *= mix(.54,1.,smoothstep(.11,.52,vWorld.y)+silver*.23);
        gl_FragColor=vec4(col*smoothstep(-.03,.08,vWorld.y),1.);
      }
    `,
  })
}

function surface(columns, rows, material) {
  const geo = new T.PlaneGeometry(1, 1, columns, rows)
  const mesh = new T.Mesh(geo, material)
  mesh.frustumCulled = false
  function update(point) {
    const vertices = geo.attributes.position
    for (let i = 0; i <= columns; i++) {
      const a = (tau * i) / columns
      for (let j = 0; j <= rows; j++)
        point(vertices, j * (columns + 1) + i, a, j / rows)
    }
    vertices.needsUpdate = true
    geo.computeVertexNormals()
  }
  return { mesh, update }
}

// A contact shadow and a subtle blue reflection travel across the studio floor
// as the volume contracts and the emblem lifts.
function floor(scene) {
  const pool = new T.Vector3(),
    badge = new T.Vector3()
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { pool: { value: pool }, badge: { value: badge } },
    vertexShader: `
      varying vec2 floorPoint;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        floorPoint=p.xz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader: `
      varying vec2 floorPoint;
      uniform vec3 pool,badge;
      void main(){
        vec2 d=(floorPoint-vec2(pool.x,0.))/vec2(pool.y,pool.y*.755);
        vec2 v=floorPoint-badge.xz;
        float falloff=1.-smoothstep(.3,1.7,length(d));
        float imprint=exp(-dot(v,v)*1.9)*(1.-smoothstep(.4,1.65,badge.y));
        float line=exp(-pow(abs(length(d)-1.08)*12.,2.)) * (0.5+0.5*sin(floorPoint.x*5.));
        float a=max(imprint,falloff*pool.z);
        gl_FragColor=vec4(vec3(.002,.008,.016)+vec3(.07,.18,.34)*line,.93*a);
      }
    `,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(10, 9), material)
  plane.rotation.x = -Math.PI / 2
  scene.add(plane)
  return function shadow(cx, radius, t) {
    pool.set(
      cx,
      Math.max(0.1, radius, 2.52 * ease(t, 4.63, 5.38)),
      1 - ease(t, 5.6, 6.2),
    )
    badge.set(1.88, 0.44 + 1.3 * ease(t, 1.53, 2.48), 0.94)
  }
}

function fluid(scene, material) {
  const shadow = floor(scene)
  const pool = surface(148, 42, material)
  const droplets = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 7),
    material,
    410,
  )
  const profile = [
    [0.245, 0],
    [0.162, 0.08],
    [0.107, 0.18],
    [0.072, 0.36],
    [0.05, 0.69],
    [0.041, 0.91],
    [0.03, 0.98],
    [0, 1],
  ]
  const spikes = new T.InstancedMesh(
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      11,
    ),
    material,
    126,
  )
  spikes.frustumCulled = droplets.frustumCulled = false
  scene.add(pool.mesh, droplets, spikes)
  const transform = new T.Object3D(),
    axis = vec(),
    up = vec(0, 1, 0)
  const seeds = Array.from({ length: 410 }, (_, i) => [
    random(i),
    random(i + 67),
    random(i + 345),
    random(i + 529),
    random(i + 933),
  ])
  const drop = (x, y, z, r) => {
    transform.position.set(x, y, z)
    transform.scale.set(r, 1.14 * r, r)
    transform.updateMatrix()
    droplets.setMatrixAt(droplets.count++, transform.matrix)
  }
  function draw(t, phase, root) {
    const globe = ease(t, 2.95, 3.79) * (1 - ease(t, 4.27, 4.97))
    const disturbance = ease(t, 3.81, 4.38) * (1 - ease(t, 4.5, 5.38))
    const radius =
      (1.974 + 0.07 * cos(phase * 2) - 0.38 * globe) * (1 - ease(t, 5.13, 5.88))
    const cx = -0.72 + 0.72 * ease(t, 1.6, 3.6)
    shadow(cx, radius, t)
    const impact = gauss((t - 3.55) / 0.32)
    const pull = ease(t, 0, 0.88) * (1 - ease(t, 2.85, 3.64))
    pool.mesh.visible = radius > 0.02
    if (pool.mesh.visible)
      pool.update((p, i, a, v) => {
        const r = sin(v * 1.785)
        const wave =
          0.053 * sin(5 * a + phase) +
          0.05 * sin(3 * a - 1.6 * phase) +
          0.025 * sin(9 * a - phase) +
          0.012 * cos(14 * a + phase)
        const radial = radius * (r + (1 - globe) * wave * r * r)
        const x = cx + radial * cos(a),
          z = radial * sin(a) * (0.74 + globe * 0.17)
        const d = sqrt((x - root.x) ** 2 + (z - root.z) ** 2)
        const curve = Math.max(0, cos(1.785 * v))
        let h =
          0.035 + 0.145 * sqrt(curve) + globe * (0.32 * sqrt(curve) + 0.06)
        h +=
          (1 - globe) *
          ((0.38 - 0.12 * pull) * gauss(d / (0.66 - pull * 0.19)) +
            0.059 * (1 - r) * sin(d * 11 - 5 * phase) +
            0.032 * sin(x * 5 + z * 3 - phase) * cos(z * 6 - x * 3 + 2 * phase))
        h += 0.15 * impact * gauss((d - (t - 3.24) * 3) / 0.226)
        h +=
          disturbance *
          (0.084 +
            0.049 * sin(x * 19 + z * 11 + t * 18) +
            0.035 * cos(z * 23 - x * 8 + t * 24))
        p.setXYZ(i, x, h * (1 - ease(t, 5.1, 5.73)) - 0.7 * ease(v, 0.85, 1), z)
      })
    droplets.count = 0
    transform.quaternion.identity()
    seeds.forEach(([u, v, w, size, jitter], i) => {
      const a = tau * u
      if (i < 68 && t < 3.64) {
        const r = radius * (1.08 + 0.31 * v)
        const x = cx + r * cos(a)
        if (x < 1.13 && x > -3.36)
          drop(
            x,
            0.04 + 0.018 * sin(i + phase),
            r * 0.69 * sin(a),
            (0.015 + 0.065 * size ** 4) * (1 - ease(t, 2.8, 3.65)),
          )
      }
      for (const start of [0.25, 3.18, 4.06, 5.28]) {
        if (start < 4 && i >= 100) continue
        const age = t - start - 0.46 * jitter
        const life = (0.31 + 0.73 * w) * (start === 4.06 ? 1.24 : 0.89)
        if (age < 0 || age > life) continue
        const r = 0.34 + age * (0.52 + 1.68 * v)
        drop(
          (start < 1 ? root.x : 0) + r * cos(a),
          0.13 + age * (life - age) * 5.8 + (start > 5 ? 0.52 : 0),
          0.75 * r * sin(a),
          0.009 + 0.045 * size ** 3,
        )
      }
    })
    droplets.instanceMatrix.needsUpdate = true
    spikes.count = 0
    if (t > 3.78 && t < 5.55)
      for (let i = 0; i < 126; i++) {
        const a = i * 2.39996,
          r = sqrt((i + 0.3) / 126)
        const [u, v, w] = seeds[i]
        const start = 3.84 + 0.27 * r + 0.14 * u
        const scale =
          ease(t, start, start + 0.48) *
          (1 - ease(t, 4.54 + 0.3 * v, 5.26 + 0.27 * w))
        if (scale < 0.01) continue
        axis.set(0.65 * r * cos(a), 1, 0.65 * r * sin(a)).normalize()
        transform.quaternion.setFromUnitVectors(up, axis)
        transform.position.set(1.5 * r * cos(a), 0.125, 1.34 * r * sin(a))
        const width = (0.68 + 0.37 * v) * Math.min(1, scale * 6)
        transform.scale.set(
          width,
          scale * (1.45 + 0.68 * w) * (1.22 - 0.35 * r),
          width,
        )
        transform.updateMatrix()
        spikes.setMatrixAt(spikes.count++, transform.matrix)
      }
    spikes.instanceMatrix.needsUpdate = true
  }
  return draw
}

function grasp(scene, metal, silver) {
  const badge = emblem(silver)
  const hand = liquidHand(metal)
  const arm = surface(32, 22, metal)
  scene.add(badge, hand.mesh, arm.mesh)
  const basis = new T.Matrix4()
  const across = vec(),
    along = vec(),
    normal = vec(),
    wrist = vec()
  const bend = new T.QuadraticBezierCurve3()
  const axis = vec(),
    tangent = vec(),
    bitangent = vec(),
    point = vec(),
    offset = vec()
  const scale = 1.154
  hand.mesh.scale.setScalar(scale)
  badge.scale.setScalar(scale)
  return function draw(t, root) {
    const lift = ease(t, 1.53, 2.48)
    const dive = ease(t, 2.73, 3.57)
    badge.visible = t < 3.64
    hand.mesh.visible = arm.mesh.visible = t > 0.04 && t < 3.68
    if (!badge.visible && !hand.mesh.visible) return
    badge.position.set(
      1.88 - 1.31 * lift - 0.51 * dive,
      0.438 + 1.217 * lift - 2.72 * dive,
      0.74 - 0.57 * lift - 0.22 * dive,
    )
    badge.rotation.set(
      -1.106 + 1.086 * lift - 0.89 * dive,
      -0.093 + 0.503 * lift - 0.48 * ease(t, 2.34, 2.993),
      -0.018 - 0.032 * lift + 0.07 * ease(t, 2.15, 2.85),
      'YXZ',
    )
    if (!hand.mesh.visible) return
    const open = ease(t, 0.45, 1.19) * (1 - ease(t, 1.17, 1.53))
    const reach = ease(t, 0.66, 1.32)
    const center = hand.mesh.position
    point
      .set(-0.5, 0.424, 0.206)
      .multiplyScalar(scale)
      .applyQuaternion(badge.quaternion)
      .add(badge.position)
    center.set(-0.56, -1 + 2.61 * ease(t, 0.1, 0.87), -0.18).lerp(point, reach)
    center.y += 0.4 * open
    // Rotate the palm into the plane of the left wing before closing the grip.
    along
      .set(0, 1, 0)
      .lerp(point.set(0.84, 0.5426, 0).applyQuaternion(badge.quaternion), reach)
      .normalize()
    across
      .set(1, 0, 0)
      .lerp(
        point.set(0.5426, -0.84, 0).applyQuaternion(badge.quaternion),
        reach,
      )
    normal.crossVectors(across, along).normalize()
    across.crossVectors(along, normal)
    hand.mesh.quaternion.setFromRotationMatrix(
      basis.makeBasis(across, along, normal),
    )
    hand.pose(open)
    wrist.copy(center).addScaledVector(along, -0.68 * scale)
    bend.v0.copy(root)
    bend.v1.lerpVectors(root, wrist, 0.5).add(offset.set(-0.23, 0.08, -0.14))
    bend.v2.copy(wrist)
    arm.update((p, i, a, v) => {
      bend.getPoint(v, point)
      bend.getTangent(v, axis)
      tangent.set(axis.y, -axis.x, 0).normalize()
      bitangent.crossVectors(axis, tangent)
      const r =
        scale *
        (0.222 + 0.137 * (1 - v) ** 2 + 0.045 * gauss((v - 0.22) / 0.33))
      point
        .addScaledVector(tangent, r * cos(a))
        .addScaledVector(bitangent, r * sin(a))
      p.setXYZ(i, point.x, point.y, point.z)
    })
  }
}

function assemble(scene, metal) {
  const { frame, pack, motor, wheels } = rollingPlatform()
  motor.position.set(-1.42, 0.016, 0.22)
  const platform = new T.Group()
  platform.add(frame, pack, motor, ...wheels)
  const coat = surface(112, 34, metal)
  scene.add(platform, coat.mesh)
  // Simple directional lighting for the brief chassis pass. Share all
  // geometry with the existing detailed underbody scene.
  const finishes = new Map()
  platform.traverse((node) => {
    if (!node.isMesh) return
    const source = node.material
    if (!finishes.has(source)) {
      const grey =
        source.color.r * 0.3 + source.color.g * 0.5 + source.color.b * 0.2
      finishes.set(
        source,
        new T.MeshPhongMaterial({
          color: new T.Color(0.66 * grey, 0.79 * grey, grey),
          specular: grey > 0.05 ? 0x9098b5 : 0x272931,
          shininess: 34,
        }),
      )
      source.dispose()
    }
    node.material = finishes.get(source)
  })
  const key = new T.DirectionalLight(0xf0f6ff, 2.4)
  key.position.set(3, 4, 3)
  const rim = new T.DirectionalLight(0x438eff, 4)
  rim.position.set(-3, 3, -2)
  scene.add(key, rim, new T.HemisphereLight(0xc7e0ff, 0x181d2c, 1.1))
  return function draw(t) {
    platform.visible = t > 4.45 && t < 6.44
    coat.mesh.visible = t > 5.14 && t < 6.48
    if (!platform.visible && !coat.mesh.visible) return
    const deploy = ease(t, 4.51, 5.2)
    const yaw = -1.52 + 0.958 * ease(t, 4.68, 5.82)
    const size = 1.415 * deploy
    platform.rotation.y = yaw
    platform.position.set(-0.19 * deploy, 0.5 * deploy, 0.03)
    platform.scale.set(-size, size, size)
    wheels.forEach((wheel) => {
      wheel.position.z =
        Math.sign(wheel.position.z) * (0.84 + 0.43 * gauss((t - 5.07) / 0.24))
      wheel.rotation.z = 4.3 * (1 - ease(t, 4.72, 5.96))
    })
    const grow = ease(t, 5.14, 5.96) * (1 - ease(t, 6.17, 6.48))
    if (coat.mesh.visible) {
      coat.mesh.rotation.y = yaw
      coat.update((p, i, a, v) => {
        const rad = sin(v * 2.18) ** 0.635
        const x = 2.54 * rad * cos(a),
          z = 1.08 * rad * sin(a)
        const h = Math.max(0, cos(v * 2.18)) ** 0.63
        const wave =
          0.08 * sin(x * 8 + z * 5 + 7 * t) +
          0.05 * sin(22 * x - z * 11 + t * 21)
        const y =
          0.54 +
          grow * h * (1.38 + wave) * (1 - 0.5 * ease(x, 0.64, 2)) -
          0.46 * ease(v, 0.684, 1)
        p.setXYZ(i, (x - 0.22) * grow, y, z * grow)
      })
    }
  }
}

export function createMercury(canvas, software) {
  const renderer =
    software ??
    new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 45)
  const light = { value: new T.Vector2() }
  const metal = chrome(light),
    silver = chrome(light, 1)
  const pool = fluid(scene, metal),
    arm = grasp(scene, metal, silver)
  const root = vec(),
    target = vec()
  let platform
  function resize() {
    const width = Math.min(
      1500,
      Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)),
    )
    renderer.setSize(width, Math.round(width / 1.6), false)
  }
  resize()
  function draw(t, phase, pointer) {
    if (!platform && t > 0.08) platform = assemble(scene, metal)
    light.value.set(pointer.x + 0.35 * sin(phase * 0.89), pointer.y)
    root.set(
      -0.76 + 0.24 * ease(t, 0.5, 1.51),
      -0.29,
      -0.2 + 0.04 * ease(t, 0.5, 1.51),
    )
    const pitch =
      0.336 +
      0.058 * ease(t, 0.8, 1.45) -
      0.17 * ease(t, 1.52, 2.4) +
      0.16 * ease(t, 2.8, 3.63) -
      0.15 * ease(t, 4, 5.64)
    const width =
      7.47 - 0.92 * gauss((t - 2.54) / 0.93) - 0.72 * gauss((t - 3.86) / 0.5)
    const height =
      0.89 +
      0.31 * ease(t, 0.5, 2.35) -
      0.49 * ease(t, 2.9, 3.77) +
      0.45 * ease(t, 3.88, 4.61) -
      0.2 * ease(t, 4.89, 5.89)
    target.set(0, height, 0)
    camera.position.set(
      pointer.x * 0.83,
      13 * sin(pitch) + height + pointer.y * 0.65,
      13 * cos(pitch),
    )
    camera.lookAt(target)
    camera.right = width / 2
    camera.left = -width / 2
    camera.top = width / 3.2
    camera.bottom = -width / 3.2
    camera.updateProjectionMatrix()
    arm(t, root)
    pool(t, phase, root)
    platform?.(t)
    renderer.render(scene, camera)
  }
  function dispose() {
    const materials = new Set()
    scene.traverse((node) => {
      if (!node.isMesh) return
      if (node.isInstancedMesh) node.dispose()
      node.geometry.dispose()
      materials.add(node.material)
    })
    materials.forEach((m) => m.dispose())
    renderer.dispose()
  }
  return { draw, resize, dispose }
}
