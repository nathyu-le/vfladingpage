import gsap from 'gsap'

export const reduced = matchMedia('(prefers-reduced-motion: reduce)')
export const photo = (car, color) => './cars/' + car.id + '-' + color + '.webp'
const paint = {
  'Infinity Blanc': '#f3f3f1',
  'Desat Silver': '#b5b5b4',
  'Zenith Grey': '#929497',
  'Jet Black': '#25262b',
  'Solar Ruby': '#c81128',
  'Crimson Red': '#911222',
  'Sky Blue': '#7cc4ea',
  Yellow: '#fed837',
  'Summer Yellow': '#ffbb18',
  'Urban Mint': '#99a68b',
  'Rose Pink': '#ed94b2',
  'Be Pebble': '#d9c6af',
  'Pebble Beige': '#d9c6af',
  'Ivy Green': '#385953',
  'Starburst Blue': '#3165b0',
  'Moonlit Ocean': '#263751',
  'Introspective Brown': '#6a4635',
  'Stealth Gray': '#68686b',
  'Vitality Orange': '#fd7418',
  'Mysterioso Purple': '#695a7b',
  'Rose Metallic': '#c35d80',
  'Tropical Jade': '#00a398',
  'Aqua Blue': '#10b9cd',
}

export function swatches(car, shade) {
  return car.colors
    .map((name, i) => {
      const [body, roof] = name.split(' - ')
      return `<button class="swatch" data-color="${i}" aria-label="${name}" title="${name}" aria-pressed="${i === shade}">
      <span style="--color:${paint[body]};--roof:${paint[roof] || paint[body]}"></span></button>`
    })
    .join('')
}

// Only the latest requested photo may take over after decoding.
export function viewer(container) {
  let version = 0
  let animation
  return async function show(car, color, mode, direction = 1) {
    const ticket = ++version
    const next = new Image()
    next.alt = 'VinFast ' + car.name + ' ' + (car.colors[color] || '')
    next.src = photo(car, color)
    try {
      await next.decode()
    } catch {
      if (version !== ticket) return
      next.src = './cars/' + car.id + '-thumb.webp'
    }
    if (version !== ticket) return
    animation?.progress(1)
    const old = container.lastElementChild
    next.className = 'render'
    if (!old || reduced.matches || mode === 'instant') {
      container.replaceChildren(next)
      return
    }
    container.append(next)
    const finish = () => {
      old.remove()
      next.removeAttribute('style')
    }
    animation = gsap.timeline({ onComplete: finish })
    if (mode === 'paint') {
      // A feathered wave starts above the swatches and travels over the bodywork.
      const x =
        car.colors.length === 1
          ? 50
          : 32 + (36 * color) / (car.colors.length - 1)
      next.style.maskImage = `radial-gradient(ellipse 100% 185% at ${x}% 76%, #000 var(--wave), transparent calc(var(--wave) + 10%))`
      animation.fromTo(
        next,
        { '--wave': '-10%' },
        { '--wave': '88%', duration: 0.95, ease: 'power1.inOut' },
      )
    } else {
      animation
        .to(old, {
          xPercent: -6 * direction,
          opacity: 0,
          duration: 0.32,
          ease: 'power2.in',
        })
        .fromTo(
          next,
          { xPercent: 11 * direction, opacity: 0 },
          { xPercent: 0, opacity: 1, ease: 'power3.out', duration: 0.65 },
          0.14,
        )
    }
  }
}
