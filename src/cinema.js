import './cinema.css'
import fullFilm from './media/genesis.mp4'
import compactFilm from './media/mobile.mp4'
import ripple from './media/ripple.mp4'
import { reduced } from './showroom.js'

const actions = {
  ready: [
    'Xem phim',
    'M6 4.5a1 1 0 0 1 1.5-.86l13 7.5a1 1 0 0 1 0 1.72l-13 7.5A1 1 0 0 1 6 19.5Z',
  ],
  playing: ['Tạm dừng', 'M5 4h5v16H5zm9 0h5v16h-5z'],
  loading: ['Đang tải', 'M12 1a11 11 0 0 1 11 11h-3a8 8 0 0 0-8-8z'],
  ended: ['Xem tổng quan', 'M4 4h16v16h-2V7.4L5 20.4l-1.4-1.4 13-13H4Z'],
}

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
  const film = screen.getBoundingClientRect()
  const target = photo.getBoundingClientRect()
  const travel = overview.getBoundingClientRect().top - header.offsetHeight
  if (travel < 10) return
  const y0 = window.scrollY
  const ratio = photo.naturalWidth / photo.naturalHeight
  // The final film frame places the manufacturer's cutout inside a wider studio shot.
  const from = {
    width: film.width * 0.907,
    x: film.left + film.width / 2,
    y: film.top + film.height * 0.188,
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

export function cinema() {
  const stage = document.querySelector('#khoi-nguon')
  const find = (selector) => stage.querySelector(selector)
  const header = document.querySelector('header')
  const video = find('video')
  const idle = find('.ripples')
  const screen = find('.screen')
  const overview = document.getElementById('tong-quan')
  const bar = find('.film-track div')
  const clock = find('time')
  const watch = find('.watch')
  const swipe = find('.swipe')
  const dialog = document.querySelector('dialog')
  let mode = 'ready'
  let raf, distance
  const coarse = matchMedia('(pointer: coarse)')
  function state(next) {
    mode = stage.dataset.mode = next
    if (next !== 'ready' || reduced.matches) {
      idle.pause()
      idle.hidden = true
    }
    if (next === 'unavailable') screen.style.setProperty('--pull', '1')
    const [label, icon] =
      actions[next] || actions[next === 'paused' ? 'ready' : 'ended']
    find('.watch span').textContent = next === 'paused' ? 'Tiếp tục' : label
    find('.watch path').setAttribute('d', icon)
    const gesture = coarse.matches ? 'Vuốt' : 'Cuộn'
    find('.swipe span').textContent =
      next === 'ready' && !reduced.matches
        ? gesture + ' để khám phá'
        : next === 'ended'
          ? gesture + ' để tiếp tục'
          : 'Tới tổng quan'
  }
  function time() {
    cancelAnimationFrame(raf)
    const seconds = Math.floor(video.currentTime)
    const stamp = '00:' + String(seconds).padStart(2, '0')
    if (clock.textContent !== stamp) clock.textContent = stamp
    bar.style.transform =
      'scaleX(' + video.currentTime / (video.duration || 8.3) + ')'
    const pull = Math.min(1, Math.max(0, (video.currentTime - 4.78) / 1.63))
    screen.style.setProperty('--pull', pull * pull * (3 - 2 * pull))
    if (!video.paused) raf = requestAnimationFrame(time)
  }
  function load() {
    if (video.src) return
    video.muted = true
    video.src = matchMedia('(max-width: 760px)').matches
      ? compactFilm
      : fullFilm
  }
  function play(restart = false) {
    if (mode === 'unavailable') return enter()
    load()
    if (restart || video.ended) video.currentTime = 0
    time()
    state('loading')
    video.play().catch((error) => {
      if (error.name !== 'AbortError')
        state(video.error ? 'unavailable' : 'paused')
    })
  }
  function enter() {
    if (mode === 'ended') carryCar(stage, screen, overview, header)
    video.pause()
    overview.scrollIntoView({
      behavior: reduced.matches ? 'instant' : 'smooth',
    })
  }
  watch.onclick = () => {
    if (mode === 'ended' || mode === 'unavailable') enter()
    else if (!video.paused) video.pause()
    else play()
  }
  find('.restart').onclick = () => play(true)
  swipe.onclick = () =>
    mode === 'ready' && !reduced.matches ? play() : enter()
  video.onplaying = () => {
    state('playing')
    time()
  }
  video.onended = () => {
    state('ended')
    time()
  }
  video.onpause = () => {
    if (!video.ended && mode !== 'unavailable') state('paused')
    time()
  }
  video.onwaiting = () => {
    if (!video.paused) state('loading')
  }
  video.onerror = () => state('unavailable')
  reduced.addEventListener('change', () => {
    if (reduced.matches) video.pause()
    state(mode)
  })
  state(mode)

  // Only the first gesture at the top starts the film. The next independent
  // gesture enters the showroom. Native scrolling takes over below the film.
  let lastWheel = -Infinity,
    consuming = false
  function atStart() {
    return window.scrollY <= 1 && !dialog.open && !reduced.matches
  }
  function advance() {
    if (mode === 'ready' || mode === 'paused') play()
    else enter()
  }
  window.addEventListener(
    'wheel',
    (event) => {
      if (
        event.ctrlKey ||
        event.deltaY <= 0 ||
        Math.abs(event.deltaX) > event.deltaY ||
        dialog.open
      )
        return
      const now = performance.now()
      if (now - lastWheel > 190) consuming = false
      lastWheel = now
      if (!consuming && !atStart()) return
      if (!event.cancelable) return
      event.preventDefault()
      if (consuming || Math.abs(event.deltaY) < 0.65) return
      consuming = true
      advance()
    },
    { passive: false },
  )
  let start
  window.addEventListener(
    'touchstart',
    (event) => {
      start = atStart() && event.touches.length === 1 ? event.touches[0] : null
      distance = 0
    },
    { passive: true },
  )
  window.addEventListener(
    'touchmove',
    (event) => {
      if (!start || event.touches.length !== 1) {
        start = null
        return
      }
      const point = event.touches[0]
      const dy = start.clientY - point.clientY
      if (dy <= 0 || Math.abs(point.clientX - start.clientX) > dy) return
      if (event.cancelable) event.preventDefault()
      distance = dy
    },
    { passive: false },
  )
  window.addEventListener('touchend', () => {
    if (start && distance > 28 && atStart()) advance()
    start = null
  })
  window.addEventListener('keydown', (event) => {
    if (
      !atStart() ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      !['ArrowDown', 'PageDown', ' '].includes(event.key) ||
      event.target.closest('a,button,select,input')
    )
      return
    event.preventDefault()
    if (!event.repeat) advance()
  })
  function onScroll() {
    const top = stage.getBoundingClientRect().bottom - header.offsetHeight
    header.classList.toggle('daylight', top > stage.offsetHeight * 0.38)
    if (top < stage.offsetHeight * 0.58) {
      if (!video.paused) video.pause()
      if (!idle.paused) idle.pause()
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  onScroll()
  if (!reduced.matches && !location.hash && !location.search) {
    if (!navigator.connection?.saveData) {
      video.preload = 'auto'
      load()
      // A single gentle ripple in the opening shot. Keep the poster on
      // devices that block autoplay and never start the film without input.
      idle.src = ripple
      idle.muted = true
      idle.onplaying = () => {
        idle.hidden = mode !== 'ready'
      }
      idle.onended = () => {
        idle.hidden = true
      }
      idle.play().catch(() => {
        idle.hidden = true
      })
    }
  }
}
