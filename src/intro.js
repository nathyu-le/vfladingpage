import gsap from 'gsap'

export function reveal() {
  const intro = document.querySelector('#intro')
  if (!intro) return
  const events = new AbortController()
  const { signal } = events
  let entrance
  function dismiss() {
    if (signal.aborted) return
    events.abort()
    intro.remove()
    entrance?.progress(1)
  }
  for (const event of ['pointerdown', 'wheel', 'keydown', 'touchstart'])
    window.addEventListener(event, dismiss, {
      once: true,
      passive: true,
      signal,
    })
  intro.addEventListener(
    'animationstart',
    (event) => {
      if (event.animationName !== 'unveil' || window.scrollY) return
      entrance = gsap
        .timeline({
          defaults: { ease: 'power3.out', clearProps: 'transform,opacity' },
        })
        .from('#scene', { opacity: 0, xPercent: 5, duration: 1.05 })
        .from(
          '.identity, #specs, .paints, .rail',
          { opacity: 0, y: 16, duration: 0.6, stagger: 0.07 },
          0.06,
        )
        .call(dismiss)
    },
    { signal },
  )
  if (window.scrollY) dismiss()
  else setTimeout(dismiss, 3000)
}
