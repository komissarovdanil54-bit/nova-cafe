import '../css/style.css'

document.addEventListener('DOMContentLoaded', () => {
  const year = document.querySelector('[data-current-year]')
  if (year) year.textContent = String(new Date().getFullYear())

  const sceneReady = import('./scene.js')
    .then(({ initScene }) => initScene())
    .catch((error) => {
      console.error('Не удалось загрузить 3D-сцену:', error)
      const stage = document.querySelector('#cup-stage')
      const status = document.querySelector('#cup-loading')
      stage?.classList.add('cup-stage--fallback', 'cup-stage--unavailable')
      if (status) {
        status.textContent = '3D-модель временно недоступна'
        status.classList.add('cup-loading--error')
      }
      return null
    })
  Promise.all([sceneReady, import('./animations.js')])
    .then(([scene, animations]) => animations.initAnimations(scene))
    .catch((error) => console.error('Не удалось загрузить анимации:', error))

  const toggle = document.querySelector('.menu-toggle')
  const nav = document.querySelector('.main-nav')
  toggle?.addEventListener('click', () => {
    const isOpen = toggle.getAttribute('aria-expanded') === 'true'
    toggle.setAttribute('aria-expanded', String(!isOpen))
    toggle.setAttribute('aria-label', isOpen ? 'Открыть меню' : 'Закрыть меню')
    nav?.classList.toggle('is-open', !isOpen)
  })
  nav?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('is-open')
      toggle?.setAttribute('aria-expanded', 'false')
      toggle?.setAttribute('aria-label', 'Открыть меню')
    })
  })

  const offerTrack = document.querySelector('[data-offer-track]')
  const offerSlides = [...document.querySelectorAll('[data-offer-slide]')]
  const offerCount = document.querySelector('[data-offer-count]')
  const offerPrev = document.querySelector('[data-offer-prev]')
  const offerNext = document.querySelector('[data-offer-next]')
  let activeOfferIndex = 0
  const getOfferStep = () => offerTrack && offerSlides.length > 1
    ? Math.max(1, (offerTrack.scrollWidth - offerTrack.clientWidth) / (offerSlides.length - 1))
    : 0
  const updateOfferControls = () => {
    if (!offerTrack || !offerSlides.length) return
    const step = getOfferStep()
    const index = Math.min(offerSlides.length - 1, Math.round(offerTrack.scrollLeft / step))
    const changed = index !== activeOfferIndex
    activeOfferIndex = index
    if (offerCount) offerCount.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(offerSlides.length).padStart(2, '0')
    offerSlides.forEach((slide, slideIndex) => {
      const active = slideIndex === index
      slide.classList.toggle('is-active', active)
      slide.setAttribute('aria-hidden', String(!active))
      slide.inert = !active
    })
    if (changed) offerTrack.dispatchEvent(new CustomEvent('offerchange', { detail: { index } }))
    if (offerPrev) offerPrev.disabled = offerTrack.scrollLeft <= 2
    if (offerNext) offerNext.disabled = offerTrack.scrollLeft >= offerTrack.scrollWidth - offerTrack.clientWidth - 2
  }
  const moveOffer = (direction) => {
    if (!offerTrack || !offerSlides.length) return
    const step = getOfferStep()
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    offerTrack.scrollBy({ left: direction * step, behavior: reduceMotion ? 'instant' : 'smooth' })
  }
  offerPrev?.addEventListener('click', () => moveOffer(-1))
  offerNext?.addEventListener('click', () => moveOffer(1))
  offerTrack?.addEventListener('scroll', updateOfferControls, { passive: true })
  window.addEventListener('resize', () => {
    if (offerTrack) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      offerTrack.scrollTo({ left: activeOfferIndex * getOfferStep(), behavior: reduceMotion ? 'instant' : 'auto' })
    }
    updateOfferControls()
  })
  updateOfferControls()

  const journey = document.querySelector('.coffee-journey')
  const journeyProgress = document.querySelector('[data-journey-progress]')
  const journeySteps = [...document.querySelectorAll('[data-journey-step]')]
  const journeyObserver = journey && journeySteps.length && 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (!visible) {
        journeySteps.forEach((item) => {
          item.classList.remove('is-active')
          item.removeAttribute('aria-current')
        })
        return
      }
      const step = visible.target
      const activeIndex = journeySteps.indexOf(step)
      journey.dataset.activeStage = step.dataset.stage
      if (journeyProgress) journeyProgress.style.transform = `scaleY(${activeIndex / Math.max(1, journeySteps.length - 1)})`
      journeySteps.forEach((item, index) => {
        const active = item === step
        item.classList.toggle('is-active', active)
        item.classList.toggle('is-complete', index < activeIndex)
        if (active) item.setAttribute('aria-current', 'step')
        else item.removeAttribute('aria-current')
      })
    }, { rootMargin: '-35% 0px -35% 0px', threshold: [0, 0.1, 0.25, 0.5] })
    : null
  journeySteps.forEach((step) => journeyObserver?.observe(step))

  const journeyMotionObserver = journeySteps.length && 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-visible', entry.isIntersecting)
      })
    }, { rootMargin: '-6% 0px -6% 0px', threshold: 0 })
    : null
  journeySteps.forEach((step) => journeyMotionObserver?.observe(step))

  const viewer = document.querySelector('#drink-viewer')
  const viewerStage = viewer?.querySelector('.drink-viewer__stage')
  const viewerTitle = viewer?.querySelector('#drink-viewer-title')
  const stage = document.querySelector('#cup-stage')
  const stageHome = stage?.parentElement
  const stageHomeNext = stage?.nextSibling
  let lastTrigger = null

  viewer?.querySelector('[data-close-viewer]')?.addEventListener('click', () => viewer.close())
  viewer?.addEventListener('click', (event) => {
    if (event.target === viewer) viewer.close()
  })
  viewer?.addEventListener('close', () => {
    stage?.classList.remove('cup-stage--viewer')
    if (stage && stageHome) {
      const next = stageHomeNext?.parentNode === stageHome ? stageHomeNext : null
      stageHome.insertBefore(stage, next)
    }
    sceneReady.then((scene) => scene?.showBrandCup?.())
    lastTrigger?.focus({ preventScroll: true })
  })

  document.querySelectorAll('button[data-drink]').forEach((button) => {
    button.addEventListener('click', async () => {
      const scene = await sceneReady
      const drink = button.dataset.drink
      if (scene?.setDrink(drink) === false || !viewer || !viewerStage || !stage) return
      document.querySelectorAll('button[data-drink]').forEach((item) => {
        const selected = item === button
        item.classList.toggle('is-selected', selected)
        item.setAttribute('aria-pressed', String(selected))
        item.querySelector('span').textContent = selected ? '✓' : '↗'
        item.childNodes[0].textContent = selected ? 'Открыто ' : 'Открыть в 3D '
      })
      viewerTitle.textContent = button.closest('.menu-card').querySelector('h3').textContent
      lastTrigger = button
      if (!viewer.open) viewer.showModal()
      viewerStage.append(stage)
      stage.classList.add('cup-stage--viewer')
      viewer.querySelector('[data-close-viewer]')?.focus()
    })
  })
})
