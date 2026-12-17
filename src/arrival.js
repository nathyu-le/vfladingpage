import './arrival.css'
import { reduced } from './showroom.js'

// Carry the same Jet Black paint across the studio and showroom. Use the
// real element bounds so the car lands on the configurator at any aspect ratio.
function carryCar(stage, screen, overview, header) {
  const photo = overview.querySelector('#vehicle img:only-child')
  if (
    !photo?.src.endsWith('/vf9-2.webp') ||
    !photo.naturalWidth ||
    reduced.matches
  )
    return
  const target = photo.getBoundingClientRect()
  const travel = overview.getBoundingClientRect().top - header.offsetHeight
  if (travel < 10) return
  const y0 = window.scrollY
  const ratio = photo.naturalWidth / photo.naturalHeight
  const origin = screen.querySelector('.formed-car').getBoundingClientRect()
  const from = {
    width: origin.width,
    x: origin.left + origin.width / 2,
    y: origin.top,
  }
  const w = Math.min(target.width, target.height * ratio)
  const to = {
    width: w,
    x: target.left + target.width / 2,
    y: target.bottom - w / ratio - travel,
  }
  const moving = photo.cloneNode()
  moving.className = 'moving-car'
  moving.alt = ''
  const container = stage.parentElement
  const events = new AbortController()
  const { signal } = events
  function finish() {
    events.abort()
    moving.remove()
    container.classList.remove('crossing')
    container.style.removeProperty('--land')
  }
  function update() {
    const p = Math.min(1, Math.max(0, (window.scrollY - y0) / travel))
    if (p >= 0.999) return finish()
    const x = from.x + (to.x - from.x) * p
    const y = from.y + (to.y - from.y) * p
    const scale = 1 + (to.width / from.width - 1) * p
    moving.style.transform =
      'translate3d(' +
      (x - from.width / 2) +
      'px,' +
      y +
      'px,0) scale(' +
      scale +
      ')'
    container.style.setProperty('--land', Math.max(0, (p - 0.73) / 0.27))
  }
  moving.style.width = from.width + 'px'
  container.append(moving)
  container.classList.add('crossing')
  update()
  window.addEventListener('scroll', update, { signal, passive: true })
  window.addEventListener('scrollend', finish, { signal })
  window.addEventListener('pointerdown', finish, { signal })
  setTimeout(finish, 1300)
}

// The bodywork is the same transparent showroom image that the visitor
// customises below. A rippling edge wipes it on from the chassis upwards.
function revealBody(photo, canvas, t) {
  if (t < 5.46) return
  photo.style.visibility = 'visible'
  const boundary = []
  for (let i = 0; i <= 110; i++) {
    const u = i / 110
    const ripple =
      3.3 * Math.sin(31 * u + t * 7) +
      2 * Math.sin(112 * u - t * 18) +
      Math.sin(274 * u + t * 16)
    const y = 100 - 102 * (t - 5.46) + 17 * Math.abs(u - 0.47) + ripple
    boundary.push(100 * u + '% ' + Math.min(100, y) + '%')
  }
  photo.style.clipPath = 'polygon(0% 100%,' + boundary.join(',') + ',100% 100%)'
  canvas.style.opacity = Math.max(0, Math.min(1, (6.42 - t) / 0.39))
}

export function mountArrival() {
  const root = document.documentElement
  const stage = document.querySelector('#khoi-nguon')
  const overview = document.getElementById('tong-quan')
  const screen = stage.querySelector('.sculpture')
  const canvas = stage.querySelector('canvas')
  const photo = stage.querySelector('.formed-car')
  const cue = stage.querySelector('.discover')
  const dialog = document.querySelector('dialog')
  const header = document.querySelector('header')
  const swipe = matchMedia('(pointer: coarse)').matches
    ? 'Vuốt lên'
    : 'Cuộn xuống'
  const events = new AbortController()
  const { signal } = events
  let mode = 'ready',
    scene,
    step,
    waitingFor,
    started = false,
    locked = true
  let lastWheel = -Infinity,
    armedAt = Infinity
  const pointer = { x: 0, y: 0 },
    aim = { x: 0, y: 0 }
  const below = [overview, ...document.querySelectorAll('main>.lobby~*,footer')]

  function visit(target) {
    if (locked && mode !== 'complete') {
      if (!started) waitingFor = target
      begin()
      return
    }
    if (locked) release()
    if (target === overview) carryCar(stage, screen, overview, header)
    target.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' })
  }
  function release() {
    locked = false
    events.abort()
    root.classList.remove('arriving')
    below.forEach((el) => (el.inert = false))
  }
  function complete() {
    cancelAnimationFrame(step)
    scene?.dispose()
    scene = null
    mode = stage.dataset.mode = 'complete'
    screen.style.setProperty('--pull', 1)
    photo.style.removeProperty('visibility')
    photo.style.removeProperty('clip-path')
    cue.querySelector('span').textContent = swipe + ' để xem tổng quan'
    cue.disabled = false
    // A gesture already in flight cannot release the page, even if the
    // browser is still generating inertial wheel events after the last frame.
    armedAt = performance.now() + 260
    if (waitingFor) visit(waitingFor)
  }
  function begin() {
    if (started || mode === 'complete') return
    started = true
    mode = stage.dataset.mode = 'forming'
    cue.disabled = true
  }
  function advance() {
    if (mode === 'ready') begin()
    else if (mode === 'complete' && performance.now() >= armedAt)
      visit(overview)
  }
  cue.querySelector('span').textContent = swipe + ' để khám phá'
  cue.onclick = () => (mode === 'complete' ? visit(overview) : begin())

  // Honour links shared by sales staff and the OS accessibility setting.
  if (reduced.matches || (location.hash && location.hash !== '#khoi-nguon')) {
    complete()
    release()
    return visit
  }
  root.classList.add('arriving')
  below.forEach((el) => (el.inert = true))
  const pin = () => {
    if (scrollY) window.scrollTo({ top: 0, behavior: 'instant' })
  }
  pin()
  window.addEventListener('scroll', pin, { passive: true, signal })
  reduced.addEventListener(
    'change',
    () => {
      if (reduced.matches) {
        complete()
        release()
      }
    },
    { signal },
  )
  document.addEventListener(
    'click',
    (event) => {
      const link = event.target.closest('a[href^="#"]')
      if (!link) return
      const target = document.getElementById(link.hash.slice(1))
      if (!target || target === stage) return
      event.preventDefault()
      if (mode !== 'forming') visit(target)
    },
    { capture: true, signal },
  )
  window.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || dialog.open) return
      event.preventDefault()
      const now = performance.now()
      const fresh = now - lastWheel > 220
      lastWheel = now
      if (fresh && event.deltaY > 0 && event.deltaY >= Math.abs(event.deltaX)) {
        if (mode === 'complete' && now >= armedAt) {
          // Absorb only the tail of this wheel gesture during the handoff.
          const stopMomentum = new AbortController()
          let timer
          function tail(e) {
            if (e.ctrlKey || e.deltaY <= 0) return stopMomentum.abort()
            e.preventDefault()
            clearTimeout(timer)
            timer = setTimeout(() => stopMomentum.abort(), 200)
          }
          tail(event)
          window.addEventListener('wheel', tail, {
            passive: false,
            signal: stopMomentum.signal,
          })
          setTimeout(() => stopMomentum.abort(), 1200)
        }
        advance()
      }
    },
    { passive: false, signal },
  )
  let start
  window.addEventListener(
    'touchstart',
    (event) => {
      start =
        !dialog.open &&
        event.touches.length === 1 &&
        (mode === 'ready' || performance.now() >= armedAt)
          ? event.touches[0]
          : null
    },
    { passive: true, signal },
  )
  window.addEventListener(
    'touchmove',
    (event) => {
      if (dialog.open || event.touches.length > 1) {
        start = null
        return
      }
      if (event.cancelable) event.preventDefault()
    },
    { passive: false, signal },
  )
  window.addEventListener(
    'touchcancel',
    () => {
      start = null
    },
    { signal },
  )
  window.addEventListener(
    'touchend',
    (event) => {
      if (!start || dialog.open) return
      const end = event.changedTouches[0]
      const dy = start.clientY - end.clientY,
        dx = start.clientX - end.clientX
      start = null
      if (dy > 24 && dy > Math.abs(dx)) advance()
    },
    { signal },
  )
  window.addEventListener(
    'keydown',
    (event) => {
      if (
        dialog.open ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        !['ArrowDown', 'PageDown', 'End', ' '].includes(event.key) ||
        (event.key === ' ' && event.target.closest('button,a'))
      )
        return
      event.preventDefault()
      if (!event.repeat) advance()
    },
    { signal },
  )
  stage.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return
      aim.x = (2 * event.clientX) / innerWidth - 1
      aim.y = 1 - (2 * event.clientY) / innerHeight
    },
    { signal },
  )

  let time = 0,
    phase = 0,
    last = 0
  function frame(now) {
    if (mode === 'complete') return
    const dt = last ? Math.min(0.18, (now - last) * 0.001) : 0
    if (!started && last && dt < 0.033) {
      step = requestAnimationFrame(frame)
      return
    }
    last = now
    phase += dt * (started ? 1 : 0.63)
    if (started) time += dt
    pointer.x += (aim.x - pointer.x) * Math.min(1, dt * 6)
    pointer.y += (aim.y - pointer.y) * Math.min(1, dt * 6)
    if (scene) {
      try {
        scene.draw(time, phase, pointer)
      } catch {
        fallback()
      }
    }
    if (!scene) {
      const shape = stage.querySelector('.metal-fallback')
      shape.style.transform = 'scale(' + (1 + 0.06 * Math.sin(phase * 4)) + ')'
      shape.querySelector('i').style.transform =
        'translateY(' +
        (Math.sin(phase) * 5 + Math.min(100, Math.max(0, time - 2) * 100)) +
        '%)'
      shape.style.opacity = Math.min(1, Math.max(0, 6 - time))
    }
    if (time > 4.7) {
      const pull = Math.min(1, (time - 4.7) / 1.7)
      screen.style.setProperty('--pull', pull * pull * (3 - 2 * pull))
      screen.style.setProperty('--shine', 1 - pull)
      revealBody(photo, canvas, time)
    }
    if (time >= 6.86) complete()
    else step = requestAnimationFrame(frame)
  }
  function fallback() {
    scene?.dispose()
    scene = null
    stage.dataset.flat = ''
    canvas.hidden = true
  }
  canvas.addEventListener('webglcontextlost', fallback, { signal })
  window.addEventListener('resize', () => scene?.resize(), { signal })
  async function mount() {
    try {
      const { createMercury } = await import('./mercury.js')
      if (mode === 'complete') return
      if (
        canvas.getContext('webgl2', {
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
        })
      )
        scene = createMercury(canvas)
      else {
        const { canvasRenderer } = await import('./software.js')
        scene = createMercury(canvas, canvasRenderer(canvas))
      }
    } catch {
      fallback()
    }
    if (mode !== 'complete') step = requestAnimationFrame(frame)
  }
  mount()
  return visit
}
