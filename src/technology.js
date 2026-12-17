import gsap from 'gsap'
import './technology.css'

const chapters = [
  [
    'Tổng quan',
    'Bên trong VF 7',
    'Tách từng lớp thân xe, khám phá cách bộ pin và mô-tơ đưa chiếc SUV điện chuyển động.',
  ],
  [
    'Thân xe',
    'Thân xe',
    'Đường mái vuốt thấp và tay nắm cửa ẩn giúp luồng khí lướt dọc thân xe. Bên dưới khoang hành khách là bộ pin và hệ truyền động điện.',
  ],
  [
    'Pin cao áp',
    'Pin cao áp',
    'Các mô-đun pin nằm phẳng dưới sàn, cung cấp điện cho mô-tơ. Vị trí này giúp hạ trọng tâm xe và dành thêm không gian cho hành khách.',
  ],
  [
    'Mô-tơ điện',
    'Mô-tơ điện',
    'Dòng điện qua các cuộn dây đồng tạo ra từ trường quay, kéo rô-to chuyển động. Lực kéo truyền tới bánh xe ngay khi bạn nhấn ga.',
  ],
  [
    'Hệ thống treo',
    'Hệ thống treo',
    'Khi bánh xe đi qua gờ, lò xo nén lại rồi giãn ra. Bộ giảm chấn kiểm soát dao động để thân xe ít rung và bánh xe bám đường tốt hơn.',
  ],
  [
    'Lắp lại',
    'Cầm lái VF 7',
    'Cảm nhận sức kéo khi tăng tốc và độ ổn định khi vào cua trên cung đường lái thử.',
  ],
]
const last = chapters.length - 1
const clamp = gsap.utils.clamp(0, 1)
function smooth(t) {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}

export function mountTech(driveUrl) {
  const section = document.getElementById('cong-nghe')
  const get = (selector) => section.querySelector(selector)
  const stage = get('.tech-stage')
  const art = get('.machine')
  const canvas = get('canvas')
  const fallback = get('.chassis')
  const body = get('.bodywork')
  const shell = get('#shell-layer')
  const nose = get('#nose')
  const leader = get('.leader')
  const path = get('.leader path')
  const dot = get('.leader g')
  const copy = get('.chapter')
  const drive = get('#tech-drive')
  drive.href = driveUrl
  const buttons = chapters.map(([label], i) => {
    const button = document.createElement('button')
    button.dataset.part = i
    button.dataset.short = [
      'Mở đầu',
      'Thân xe',
      'Pin',
      'Mô-tơ',
      'Hệ treo',
      'Lắp lại',
    ][i]
    button.innerHTML = '<span>0' + (i + 1) + '</span><b>' + label + '</b>'
    button.ariaLabel = label
    get('#chapters').append(button)
    return button
  })

  let current = -1,
    render,
    progress = 0,
    trigger,
    metrics
  function measure() {
    const mobile =
      getComputedStyle(stage).getPropertyValue('--stack').trim() === '1'
    metrics = {
      mobile,
      left: art.offsetLeft,
      top: art.offsetTop,
      width: art.offsetWidth,
      endX: copy.offsetLeft + (mobile ? 8 : copy.offsetWidth * 0.82),
      endY: copy.offsetTop + 8,
    }
    draw(progress, true)
  }
  function caption(i) {
    current = i
    get('.chapter-count').textContent = '0' + (i + 1) + '  /  06'
    get('.chapter h3').textContent = chapters[i][1]
    get('.chapter p').textContent = chapters[i][2]
    drive.hidden = i !== last
    get('.scroll-tip').hidden = i !== 0
    buttons.forEach((button, index) =>
      button.setAttribute('aria-pressed', index === i),
    )
  }

  // Project the point selected on the moving mesh onto the same pixel grid as the copy.
  function connect(point, amount) {
    leader.style.opacity = clamp(amount * 4)
    if (!amount) return
    const { mobile, left, top, width, endX, endY } = metrics
    const x = left + (point[0] * width) / 1536,
      y = top + (point[1] * width) / 1536
    const elbow = mobile
      ? [x - (endY - y) * 0.5, endY - 18]
      : [x - Math.abs(y - endY) * 0.82 - 26, endY]
    path.setAttribute(
      'd',
      'M' +
        x +
        ' ' +
        y +
        ' L' +
        elbow.join(' ') +
        ' L' +
        endX +
        ' ' +
        (mobile ? endY - 18 : endY),
    )
    path.style.strokeDashoffset = 1 - amount
    dot.setAttribute('transform', 'translate(' + x + ' ' + y + ')')
  }

  // A layered cutaway remains usable while loading and on devices without WebGL.
  function drawFallback(p, part, lift) {
    const points = [
      [768, 512],
      [768, 512],
      [858, 640],
      [518, 686],
      [1075, 532],
      [768, 512],
    ]
    const idx = Math.min(last - 1, Math.floor(p))
    const mix = smooth(p - idx)
    const [x, y] = points[idx].map((n, i) => n + (points[idx + 1][i] - n) * mix)
    const zoom = 1 + 1.1 * smooth(p - 1) * smooth(last - p)
    const center = clamp((zoom - 1) / 1.1)
    const offsetX = (768 - x * zoom) * center,
      offsetY = (512 - y * zoom) * center - 98 * (1 - lift)
    fallback.style.setProperty('--cover', 1 - lift)
    fallback.style.transform =
      'translate(' +
      offsetX / 15.36 +
      '%,' +
      offsetY / 10.24 +
      '%) scale(' +
      zoom +
      ')'
    return [points[part][0] * zoom + offsetX, points[part][1] * zoom + offsetY]
  }
  function draw(value, force = false) {
    if (!metrics || (value === progress && !force)) return
    progress = value
    const part = Math.round(value)
    if (current !== part) caption(part)
    const distance = Math.abs(value - part)
    const visible = 1 - smooth((distance - 0.26) / 0.24)
    const line = 1 - smooth((distance - 0.19) / 0.3)
    const offset = 1 - visible
    copy.style.opacity = visible
    copy.style.translate = metrics.mobile
      ? '0 ' + -offset * 42 + 'px'
      : offset * 76 + 'px 0'
    buttons.forEach((el, i) =>
      el.style.setProperty('--fill', clamp(value + 1 - i)),
    )

    // Short holds at each stop give visitors time to read without exact scrolling.
    const index = Math.floor(value)
    const p = index + clamp((value - index - 0.13) / 0.74)
    const lift = smooth(p) * smooth((5 - p) / 0.35)
    const away = smooth((p - 1) * 1.9) * smooth((4.89 - p) * 4.1)
    body.style.opacity = 1 - away
    shell.setAttribute(
      'transform',
      'translate(0 ' + (212 * (1 - lift) - 270 * away) + ')',
    )
    nose.setAttribute(
      'transform',
      'translate(' +
        (180 * (1 - lift) - 360 * away) +
        ' ' +
        (-8 * (1 - lift) + 44 * away) +
        ') scale(' +
        (1 + 0.05 * (1 - lift)) +
        ' ' +
        (0.9 + 0.1 * lift) +
        ')',
    )
    art.style.setProperty('--floor', 1 - away)
    // Retrace the final few centimetres of assembly at the original camera angle.
    const pose = p > 4 ? (p > 4.65 ? (5 - p) / 0.35 : 4 + (p - 4) / 0.65) : p
    const point = render
      ? render(pose, part, metrics.width)
      : drawFallback(pose, part, lift)
    connect(part === 1 ? [692, 265] : point, part > 0 && part < last ? line : 0)
  }
  measure()
  new ResizeObserver(measure).observe(stage)
  const observer = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      try {
        const { createPlatform } = await import('./powertrain.js')
        render = createPlatform(canvas)
        if (!render) return
        draw(progress, true)
        fallback.hidden = true
      } catch (error) {
        console.warn('Đang dùng hình minh họa thay cho WebGL', error)
        render = null
        canvas.hidden = true
        draw(progress, true)
      }
    },
    { rootMargin: '0px 0px -1px' },
  )
  observer.observe(section)
  canvas.addEventListener('webglcontextlost', () => {
    render = null
    canvas.hidden = true
    fallback.hidden = false
    draw(progress, true)
  })

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const state = { step: 0 }
    const tween = gsap.to(state, {
      step: last,
      ease: 'none',
      onUpdate: () => draw(state.step),
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.33,
        invalidateOnRefresh: true,
      },
    })
    trigger = tween.scrollTrigger
    return () => {
      trigger = null
      draw(Math.round(progress), true)
    }
  })
  buttons.forEach((button, i) => {
    button.onclick = () => {
      if (!trigger) return draw(i)
      window.scrollTo({
        top: trigger.start + ((trigger.end - trigger.start) * i) / last,
        behavior: 'smooth',
      })
    }
  })
}
