import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import './style.css'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  createIcons,
  ArrowUpRight,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SteeringWheel,
  Menu,
  X,
  Maximize,
  BatteryCharging,
  Zap,
  Route,
  Plus,
  Phone,
  Mail,
  Copy,
} from 'lucide'
import cars from './cars.json'
import { swatches, viewer, photo, reduced } from './showroom.js'
import { panels, comparison } from './panels.js'

const $ = (selector) => document.querySelector(selector)
const all = (selector) => document.querySelectorAll(selector)
const icons = () =>
  createIcons({
    icons: {
      ArrowUpRight,
      ArrowUp,
      ChevronDown,
      ChevronLeft,
      ChevronRight,
      SteeringWheel,
      Menu,
      X,
      Maximize,
      BatteryCharging,
      Zap,
      Route,
      Plus,
      Phone,
      Mail,
      Copy,
    },
    attrs: { 'aria-hidden': 'true', 'stroke-width': 1.65 },
  })
const rail = $('#models')
const dialog = $('dialog')
const showCar = viewer($('#vehicle'))
const selections = new Map()
const search = new URLSearchParams(location.search)
let car =
  cars.find((item) => item.id === search.get('xe')) ||
  cars.find((item) => item.id === 'vf7')
const requested = Number(search.get('mau') ?? -1)
let color =
  Number.isInteger(requested) && requested >= 0 && requested < car.colors.length
    ? requested
    : car.id === 'vf7'
      ? 1
      : 0
let zoomCar

function updateUrl() {
  const url = new URL(location.href)
  url.searchParams.set('xe', car.id)
  url.searchParams.set('mau', color)
  history.replaceState(null, '', url)
}

function selectColor(value) {
  if (value === color) return
  color = value
  updateUrl()
  showCar(car, color, 'paint')
  zoomCar?.(car, color, 'paint')
  all('[data-color]').forEach((button) =>
    button.setAttribute('aria-pressed', +button.dataset.color === color),
  )
  all('#shade, .zoom-name').forEach(
    (label) => (label.textContent = car.colors[color]),
  )
}

function alignRail(animate) {
  const item = rail.querySelector('[aria-pressed="true"]')
  const left = item.offsetLeft - (rail.clientWidth - item.offsetWidth) / 2
  rail.scrollTo({
    left,
    behavior: animate && !reduced.matches ? 'smooth' : 'instant',
  })
}

function selectCar(next, direction = 1, initial = false) {
  if (!initial) {
    if (next === car) return alignRail(true)
    selections.set(car.id, color)
    car = next
    color = selections.get(next.id) ?? (next.id === 'vf7' ? 1 : 0)
    updateUrl()
  }
  showCar(car, color, initial ? 'instant' : 'model', direction)
  $('#category').textContent = car.type
  $('h1').textContent = car.name.replace('Thế hệ mới', 'Thế hệ mới')
  $('h1').className =
    car.name.length <= 4 ? '' : car.name.length < 9 ? 'medium' : 'long'
  $('#price').textContent = car.variants[0].price.toLocaleString('vi-VN') + ' ₫'
  $('#specs').innerHTML = [
    ['route', 'Quãng đường', car.range, 'km'],
    ['zap', 'Công suất', car.power, 'kW'],
    ['battery-charging', 'Dung lượng pin', car.battery, 'kWh'],
  ]
    .map(
      ([icon, label, value, unit]) =>
        `<div><dt><i data-lucide="${icon}"></i>${label}</dt><dd>${value.toLocaleString('vi-VN')} <span>${unit}</span></dd></div>`,
    )
    .join('')
  $('#swatches').innerHTML = swatches(car, color)
  $('#swatches').hidden = !car.colors.length
  $('#shade').textContent =
    car.colors[color] || 'Màu minh họa · Liên hệ để chọn màu'
  all('[data-drive]').forEach(
    (a) => (a.href = import.meta.env.VITE_TEST_DRIVE_URL || car.drive),
  )
  all('#models button').forEach((b) =>
    b.setAttribute('aria-pressed', b.dataset.id === car.id),
  )
  alignRail(!initial)
  icons()
  if (!reduced.matches && !initial) {
    gsap.fromTo(
      '#model-summary, #specs, .paints',
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', overwrite: true },
    )
  }
}

function move(offset) {
  selectCar(
    cars[(cars.indexOf(car) + offset + cars.length) % cars.length],
    offset,
  )
}

rail.innerHTML = cars
  .map(
    (item) =>
      `<button data-id="${item.id}"><img src="./cars/${item.id}-thumb.webp" alt="" draggable="false">${item.name}</button>`,
  )
  .join('')
$('#previous').onclick = () => move(-1)
$('#next').onclick = () => move(1)
new ResizeObserver(() => alignRail(false)).observe(rail)
rail.onkeydown = (event) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
  event.preventDefault()
  move(event.key === 'ArrowLeft' ? -1 : 1)
  rail.querySelector('[aria-pressed="true"]').focus({ preventScroll: true })
}
let startX
$('#scene').onpointerdown = (event) => {
  startX = event.clientX
}
$('#scene').onpointercancel = () => {
  startX = undefined
}
$('#scene').onpointerup = (event) => {
  if (Math.abs(event.clientX - startX) > 48)
    move(event.clientX < startX ? 1 : -1)
  startX = undefined
}

function openPanel(key) {
  dialog.className = key
  $('#panel').innerHTML = panels[key](car, color)
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  $('.close').focus({ preventScroll: true, focusVisible: false })
  if (key === 'expand') {
    zoomCar = viewer($('.zoom-vehicle'))
    zoomCar(car, color, 'instant')
  }
  if (key === 'compare') {
    const update = () => {
      const selected = Array.from(all('dialog select'), (el) =>
        cars.find((c) => c.id === el.value),
      )
      $('#results').innerHTML = comparison(...selected)
      all('dialog select').forEach((el, i) => {
        for (const opt of el.options)
          opt.disabled = opt.value === selected[1 - i].id
      })
    }
    all('dialog select').forEach((s) => (s.onchange = update))
    update()
  }
  icons()
  if (!reduced.matches)
    gsap.fromTo(
      '#panel',
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.3 },
    )
}
dialog.addEventListener('close', () => {
  zoomCar = null
})
document.addEventListener('click', (event) => {
  const button = event.target.closest('button')
  if (button?.dataset.id) {
    const next = cars.find((item) => item.id === button.dataset.id)
    const direction = Math.sign(cars.indexOf(next) - cars.indexOf(car))
    selectCar(next, direction)
    if (dialog.open) {
      dialog.close()
      $('#tong-quan').scrollIntoView()
    }
  }
  if (button?.hasAttribute('data-color')) selectColor(+button.dataset.color)
  const action = button?.dataset.action
  if (action === 'share') {
    updateUrl()
    const link = new URL(location.href)
    link.hash = 'tong-quan'
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(link.href))
      .then(() => {
        button.textContent = 'Đã sao chép liên kết'
      })
      .catch(() => {
        window.prompt('Sao chép liên kết cấu hình', link.href)
      })
  } else if (
    action === 'close' ||
    event.target === dialog ||
    event.target.closest('dialog a[href^="#"]')
  )
    dialog.close()
  else if (action) openPanel(action)
})

const parts = [
  [
    'Pin cao áp',
    'Bộ pin đặt dưới sàn xe giúp hạ trọng tâm, giữ xe ổn định khi vào cua và dành thêm không gian cho khoang hành khách.',
    55,
    65,
  ],
  [
    'Mô-tơ điện',
    'Mô-tơ biến điện năng thành lực kéo ngay khi bạn đạp ga. Khi giảm tốc, hệ thống phanh tái sinh thu hồi một phần năng lượng về pin.',
    32,
    70,
  ],
  [
    'Khung gầm',
    'Khung gầm nâng đỡ thân xe và bảo vệ bộ pin. Hệ thống treo giúp bánh xe bám đường và giảm rung động truyền vào cabin.',
    76,
    57,
  ],
  [
    'Thân xe',
    'Đường mái vuốt thấp và tay nắm cửa ẩn trên VF 7 giúp không khí đi dọc thân xe dễ dàng hơn.',
    69,
    26,
  ],
]
$('#parts').innerHTML = parts
  .map(
    ([name, desc], i) =>
      `<div><button data-part="${i}" aria-controls="desc-${i}">${name}<i data-lucide="chevron-down"></i></button><p id="desc-${i}">${desc}</p></div>`,
  )
  .join('')
$('#markers').innerHTML = parts
  .map(
    ([name, , x, y], i) =>
      `<button style="left:${x}%;top:${y}%" data-part="${i}" aria-label="${name}"><i data-lucide="plus"></i></button>`,
  )
  .join('')
function choosePart(index) {
  all('#parts button').forEach((el, i) => {
    el.setAttribute('aria-expanded', i === index)
    el.nextElementSibling.hidden = i !== index
  })
  all('#markers button').forEach((el, i) =>
    el.setAttribute('aria-pressed', i === index),
  )
}
$('#cong-nghe').onclick = (event) => {
  const part = event.target.closest('button[data-part]')
  if (part) choosePart(+part.dataset.part)
}
choosePart(0)
selectCar(car, 1, true)
gsap.registerPlugin(ScrollTrigger)
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  gsap.from('.cutaway', {
    opacity: 0.35,
    y: 25,
    duration: 0.8,
    ease: 'power2.out',
    scrollTrigger: { trigger: '.cutaway', start: 'top 88%' },
  })
  const heading = $('.closing h2')
  heading.innerHTML = heading.innerHTML.replace(
    /[^ <>]+(?=[^<>]*(<|$))/g,
    '<span>$&</span>',
  )
  gsap.from('.closing span', {
    opacity: 0.3,
    stagger: 0.09,
    ease: 'power2.out',
    duration: 0.4,
    scrollTrigger: { trigger: heading, start: 'top 89%' },
  })
})
