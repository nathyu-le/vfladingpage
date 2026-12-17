import './arrival.css'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { reduced } from './showroom.js'

// Carry the same Jet Black paint across the studio and showroom. Use the
// real element bounds so the car lands on the configurator at any aspect ratio.
function carryCar(stage, overview, finish) {
  const container = stage.parentElement
  const photo = overview.querySelector('#vehicle img:only-child')
  const travel = stage.getBoundingClientRect().height
  const timing = {
    duration: 520,
    easing: 'cubic-bezier(.28,.30,.22,1)',
    fill: 'both',
  }
  const slide = [
    { transform: 'translate3d(0,0,0)' },
    { transform: `translate3d(0,-${travel}px,0)` },
  ]
  const animations = []
  let moving
  if (photo?.src.endsWith('/vf9-2.webp') && photo.naturalWidth) {
    // Keep the already decoded car and its reflection on screen throughout.
    moving = stage.querySelector('.formed-car')
    const origin = moving.getBoundingClientRect()
    const target = photo.getBoundingClientRect()
    const ratio = photo.naturalWidth / photo.naturalHeight
    const width = Math.min(target.width, target.height * ratio)
    const x = target.left + (target.width - origin.width) / 2
    const y = target.bottom - width / ratio - travel
    moving.className = 'moving-car'
    moving.style.width = origin.width + 'px'
    container.append(moving)
    container.classList.add('crossing')
    animations.push(
      moving.animate(
        [
          { transform: `translate3d(${origin.left}px,${origin.top}px,0)` },
          {
            transform: `translate3d(${x}px,${y}px,0) scale(${width / origin.width})`,
          },
        ],
        timing,
      ),
    )
    if (matchMedia('(max-width: 760px)').matches) {
      for (const item of overview.querySelectorAll(
        '#model-summary, .paints, .expand',
      )) {
        animations.push(
          item.animate([{ opacity: 0 }, { opacity: 1 }], {
            ...timing,
            delay: 184,
            duration: 300,
          }),
        )
      }
    }
  }
  // Only transform and opacity change during the slide, so the browser can
  // composite both sections together without running layout on every frame.
  const landing = overview.animate(slide, timing)
  animations.push(landing, stage.animate(slide, timing))
  function settle() {
    landing.onfinish = landing.oncancel = null
    for (const animation of animations) animation.cancel()
    moving?.remove()
    container.classList.remove('crossing')
    finish()
  }
  landing.onfinish = landing.oncancel = settle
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
  const swipeLabel = matchMedia('(pointer: coarse)').matches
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
  let autoEnter,
    lastWheel = -Infinity
  const pointer = { x: 0, y: 0 },
    aim = { x: 0, y: 0 }
  const below = [overview, ...document.querySelectorAll('main>.lobby~*,footer')]

  // Only the first trip into the showroom creates a history entry. Keep
  // section changes and paint selections on it so Back reopens the intro.
  window.addEventListener('popstate', () => {
    if (!location.hash || location.hash === '#khoi-nguon') location.reload()
  })
  document.querySelectorAll('a.brand').forEach((logo) => {
    logo.onclick = (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return
      event.preventDefault()
      if (history.state?.fromIntro) return history.back()
      history.replaceState(null, '', logo.href)
      location.reload()
    }
  })
  document.addEventListener(
    'click',
    (event) => {
      const link = event.target.closest('a[href^="#"]')
      if (
        !link ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return
      const target = document.getElementById(link.hash.slice(1))
      if (!target || target === stage) return
      event.preventDefault()
      if (mode !== 'forming') visit(target)
    },
    true,
  )

  function visit(target) {
    if (!locked) {
      history.replaceState(history.state, '', '#' + target.id)
      target.scrollIntoView({
        behavior: reduced.matches ? 'instant' : 'smooth',
      })
      return
    }
    if (mode === 'crossing') return
    if (mode !== 'complete') {
      if (!started) waitingFor = target
      begin()
      return
    }
    clearTimeout(autoEnter)
    mode = stage.dataset.mode = 'crossing'
    function enter() {
      history.pushState({ fromIntro: true }, '', '#' + target.id)
      release()
      if (target === overview) {
        // A trackpad can still be coasting as the car lands.
        if (performance.now() - lastWheel < 100) {
          const tail = new AbortController()
          function absorb(event) {
            const now = performance.now()
            if (event.ctrlKey || event.deltaY <= 0 || now - lastWheel > 100) {
              tail.abort()
              return
            }
            event.preventDefault()
            lastWheel = now
          }
          window.addEventListener('wheel', absorb, {
            passive: false,
            signal: tail.signal,
          })
          setTimeout(() => tail.abort(), 450)
        }
        // Give the last frame a chance to paint before measuring the chapters.
        requestAnimationFrame(() =>
          requestAnimationFrame(() => ScrollTrigger.refresh()),
        )
      } else {
        ScrollTrigger.refresh()
        target.scrollIntoView({ behavior: 'instant' })
      }
    }
    if (target === overview && !reduced.matches && overview.animate)
      carryCar(stage, overview, enter)
    else enter()
  }
  function release() {
    locked = false
    events.abort()
    stage.remove()
    root.classList.remove('arriving')
    below.forEach((el) => (el.inert = false))
  }
  function scheduleLanding() {
    clearTimeout(autoEnter)
    if (mode !== 'complete' || dialog.open || document.hidden) return
    autoEnter = setTimeout(() => {
      if (!dialog.open && !document.hidden && mode === 'complete')
        visit(overview)
    }, 480)
  }
  dialog.addEventListener('close', scheduleLanding, { signal })
  document.addEventListener('visibilitychange', scheduleLanding, { signal })
  function complete() {
    cancelAnimationFrame(step)
    scene?.dispose()
    scene = null
    mode = stage.dataset.mode = 'complete'
    screen.style.setProperty('--pull', 1)
    photo.style.removeProperty('visibility')
    photo.style.removeProperty('clip-path')
    if (waitingFor) visit(waitingFor)
    else scheduleLanding()
  }
  function begin() {
    if (started || mode === 'complete') return
    started = true
    mode = stage.dataset.mode = 'forming'
    cue.disabled = true
  }
  function advance() {
    if (mode === 'ready') begin()
    else if (mode === 'complete') visit(overview)
  }
  cue.querySelector('span').textContent = swipeLabel + ' để khám phá'
  cue.onclick = begin
  stage.addEventListener(
    'click',
    () => {
      if (mode === 'complete') visit(overview)
    },
    { signal },
  )

  // Honour links shared by sales staff and the OS accessibility setting.
  if (reduced.matches || (location.hash && location.hash !== '#khoi-nguon')) {
    release()
    return visit
  }
  history.scrollRestoration = 'manual'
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
      if (reduced.matches && mode !== 'crossing') {
        waitingFor = overview
        complete()
      }
    },
    { signal },
  )
  window.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || dialog.open) return
      event.preventDefault()
      const now = performance.now()
      const fresh = now - lastWheel > 160
      lastWheel = now
      if (fresh && event.deltaY > 0 && event.deltaY >= Math.abs(event.deltaX))
        advance()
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
        (mode === 'ready' || mode === 'complete')
          ? event.touches[0]
          : null
    },
    { passive: true, signal },
  )
  function swipe(end) {
    if (!start || !end || dialog.open) return
    const dy = start.clientY - end.clientY
    const dx = start.clientX - end.clientX
    if (dy > (mode === 'complete' ? 10 : 24) && dy > Math.abs(dx)) {
      start = null
      advance()
    }
  }
  window.addEventListener(
    'touchmove',
    (event) => {
      if (dialog.open || event.touches.length > 1) {
        start = null
        return
      }
      if (event.cancelable) event.preventDefault()
      // Start the handoff while the finger is still moving.
      if (mode === 'complete') swipe(event.touches[0])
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
      swipe(event.changedTouches[0])
      start = null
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
