import { Matrix3, Matrix4, Vector3 } from 'three'

// WebViews can disable WebGL entirely. Use the same animated geometry and
// orthographic camera, at a smaller resolution, with vertex lighting instead.
export function canvasRenderer(canvas) {
  const ctx = canvas.getContext('2d')
  const matrix = new Matrix4(),
    view = new Matrix4(),
    mvp = new Matrix4(),
    normals = new Matrix3()
  const point = new Vector3(),
    n = new Vector3()
  let width, height, depth, pixels
  let vertices = new Float32Array(0),
    worldY = new Float32Array(0)

  function setSize(requested) {
    width = canvas.width = Math.min(720, requested)
    height = canvas.height = Math.round(width / 1.6)
    depth = new Float32Array(width * height)
    pixels = ctx.createImageData(width, height)
  }

  // With orthographic projection, depth and lighting interpolate linearly.
  function triangle(i, j, k) {
    const x = vertices[i],
      y = vertices[i + 1]
    const bx = vertices[j],
      by = vertices[j + 1],
      cx = vertices[k],
      cy = vertices[k + 1]
    const x0 = Math.max(0, Math.ceil(Math.min(x, bx, cx))),
      x1 = Math.min(width - 1, Math.max(x, bx, cx))
    const y0 = Math.max(0, Math.ceil(Math.min(y, by, cy))),
      y1 = Math.min(height - 1, Math.max(y, by, cy))
    if (x0 > x1 || y0 > y1) return
    const det = (bx - x) * (cy - y) - (cx - x) * (by - y)
    if (Math.abs(det) < 1e-6) return
    for (let py = y0; py <= y1; py++)
      for (let px = x0; px <= x1; px++) {
        const b = ((px - x) * (cy - y) - (py - y) * (cx - x)) / det
        const c = ((py - y) * (bx - x) - (px - x) * (by - y)) / det
        const a = 1 - b - c
        if (a < 0 || b < 0 || c < 0) continue
        if (a * worldY[i / 4] + b * worldY[j / 4] + c * worldY[k / 4] < 0)
          continue
        const p = py * width + px
        const z =
          a * vertices[i + 2] + b * vertices[j + 2] + c * vertices[k + 2]
        if (z >= depth[p]) continue
        depth[p] = z
        const l =
          a * vertices[i + 3] + b * vertices[j + 3] + c * vertices[k + 3]
        const offset = 4 * p
        pixels.data[offset] = l * 0.94
        pixels.data[offset + 1] = l * 1.05 + 4
        pixels.data[offset + 2] = l * 1.23 + 16
        pixels.data[offset + 3] = 255
      }
  }

  function render(scene, camera) {
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    depth.fill(2)
    pixels.data.fill(0)
    scene.traverseVisible((mesh) => {
      if (!mesh.isMesh || mesh.material.transparent) return
      const { attributes, index, drawRange } = mesh.geometry
      const count = Math.min(
        index?.count ?? attributes.position.count,
        drawRange.count,
      )
      const size = index ? attributes.position.count : count
      if (vertices.length < size * 4) {
        vertices = new Float32Array(size * 4)
        worldY = new Float32Array(size)
      }
      const silver = mesh.material.uniforms?.silver?.value || 0
      const albedo = mesh.material.color?.r
      for (
        let instance = 0;
        instance < (mesh.isInstancedMesh ? mesh.count : 1);
        instance++
      ) {
        if (mesh.isInstancedMesh) {
          mesh.getMatrixAt(instance, matrix)
          matrix.premultiply(mesh.matrixWorld)
        } else matrix.copy(mesh.matrixWorld)
        view.multiplyMatrices(camera.matrixWorldInverse, matrix)
        mvp.multiplyMatrices(camera.projectionMatrix, view)
        normals.getNormalMatrix(view)
        const e = matrix.elements
        for (let i = 0; i < size; i++) {
          point.fromBufferAttribute(attributes.position, i)
          worldY[i] = point.x * e[1] + point.y * e[5] + point.z * e[9] + e[13]
          point.applyMatrix4(mvp)
          n.fromBufferAttribute(attributes.normal, i).applyNormalMatrix(normals)
          const v = 2 * n.z * (n.y + 0.12 * n.x)
          const u = 2 * n.x * n.z
          const shade =
            albedo === undefined
              ? 10 +
                silver * 102 +
                135 * (1 - Math.abs(n.z)) ** 4 +
                188 * Math.exp(-((v - 0.57) ** 2) * 57) +
                95 * Math.exp(-((v + 0.36) ** 2) * 45) +
                132 * Math.exp(-((Math.abs(u) - 0.85) ** 2) * 115)
              : 18 + albedo * (123 + 87 * n.y) + 105 * Math.max(0, n.z) ** 24
          vertices[i * 4] = (point.x + 1) * width * 0.5
          vertices[i * 4 + 1] = (1 - point.y) * height * 0.5
          vertices[i * 4 + 2] = point.z
          vertices[i * 4 + 3] = shade
        }
        if (index) {
          const ids = index.array
          for (let i = 0; i < count; i += 3)
            triangle(ids[i] * 4, ids[i + 1] * 4, ids[i + 2] * 4)
        } else for (let i = 0; i < count * 4; i += 12) triangle(i, i + 4, i + 8)
      }
    })
    ctx.putImageData(pixels, 0, 0)
  }
  return {
    setSize,
    render,
    dispose() {
      pixels = depth = vertices = worldY = null
    },
  }
}
