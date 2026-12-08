import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function initAnimations(sceneApi) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}

  const offerTrack = document.querySelector('[data-offer-track]')
  const offerSlides = [...document.querySelectorAll('[data-offer-slide]')]
  const animateOffer = (event) => {
    const slide = offerSlides[event.detail?.index]
    if (!slide) return
    const targets = slide.querySelectorAll('.offer__eyebrow, .offer__number, .offer__stamp, .offer__main h3, .offer__copy, .offer__foot, .offer-card__index, .offer-card h3, .offer-card p, .offer-card__tag')
    gsap.fromTo(targets, { autoAlpha: 0.35, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.42, stagger: 0.035, ease: 'power2.out', overwrite: true })
  }
  offerTrack?.addEventListener('offerchange', animateOffer)

  const context = gsap.context(() => {
    const logoMark = document.querySelector('.site-header .brand__mark')
    const intro = gsap.timeline({ defaults: { ease: 'power2.out' } })
    intro
      .from('.announcement', { autoAlpha: 0, y: -8, duration: 0.45 })
      .from('.studio-signature__mark', { autoAlpha: 0, scale: 0.55, rotate: -28, duration: 0.5, ease: 'back.out(1.7)' }, '-=0.1')
      .add(() => document.querySelector('.studio-signature__mark')?.classList.add('is-lit'), '-=0.08')
      .from('.studio-signature__word', { autoAlpha: 0, x: -7, duration: 0.42 }, '-=0.02')
      .from('.site-header', { autoAlpha: 0, y: -10, duration: 0.5 }, '-=0.25')
      .from('.site-header .brand__mark', { autoAlpha: 0, scale: 0.72, rotate: -18, duration: 0.42, ease: 'back.out(1.7)' }, '-=0.12')
      .add(() => logoMark?.classList.add('is-shimmer'), '-=0.12')
      .from('.site-header .brand__word', { autoAlpha: 0, x: -9, duration: 0.42 }, '-=0.1')
      .from('.site-header .main-nav a, .site-header .header-cta', { autoAlpha: 0, y: -5, duration: 0.3, stagger: 0.045 }, '-=0.14')
      .from('.hero__copy .eyebrow', { autoAlpha: 0, y: 10, duration: 0.45 }, '-=0.16')
      .from('.hero h1', { autoAlpha: 0, y: 22, duration: 0.68, ease: 'power3.out' }, '-=0.12')
      .from('.hero__lead', { autoAlpha: 0, y: 10, duration: 0.42 }, '-=0.28')
      .from('.hero__actions > *', { autoAlpha: 0, y: 10, duration: 0.4, stagger: 0.08 }, '-=0.2')
      .from('.hero-art__halo, .hero-art__orbit', { autoAlpha: 0, scale: 0.96, duration: 0.7, stagger: 0.1 }, '-=0.52')

    if (sceneApi?.modelRoot) {
      intro.from(sceneApi.modelRoot.scale, { x: 0.9, y: 0.9, z: 0.9, duration: 0.9, ease: 'power2.out' }, '-=0.6')
    }

    gsap.from('.menu-heading > *, .menu-section > .section-kicker', {
      autoAlpha: 0, y: 16, duration: 0.55, stagger: 0.1, ease: 'power2.out',
      scrollTrigger: { trigger: '.menu-section', start: 'top 76%', once: true },
    })
    gsap.from('.menu-card', {
      autoAlpha: 0, y: 22, duration: 0.58, stagger: 0.08, ease: 'power2.out',
      scrollTrigger: { trigger: '.menu-grid', start: 'top 82%', once: true },
    })
    gsap.from('.offers__heading > *, .offers .section-kicker', {
      autoAlpha: 0, y: 18, duration: 0.58, stagger: 0.09, ease: 'power2.out',
      scrollTrigger: { trigger: '.offers', start: 'top 76%', once: true },
    })
    gsap.from('.offer--featured', {
      autoAlpha: 0, y: 24, duration: 0.7, ease: 'power2.out',
      scrollTrigger: { trigger: '.offer--featured', start: 'top 84%', once: true },
    })
    gsap.from('.offer-card', {
      autoAlpha: 0, y: 20, duration: 0.56, stagger: 0.1, ease: 'power2.out',
      scrollTrigger: { trigger: '.offers__grid', start: 'top 84%', once: true },
    })
    gsap.from('.coffee-journey__header > *', {
      autoAlpha: 0, y: 18, duration: 0.58, stagger: 0.09, ease: 'power2.out',
      scrollTrigger: { trigger: '.coffee-journey', start: 'top 76%', once: true },
    })
    gsap.utils.toArray('.journey-scene').forEach((scene, index) => {
      gsap.from(scene.querySelectorAll('.journey-scene__number, .journey-scene__eyebrow, h3, .journey-scene__content > p:not(.journey-scene__eyebrow), .journey-scene__note'), {
        autoAlpha: 0, y: 17, duration: 0.5, stagger: 0.055, ease: 'power2.out',
        scrollTrigger: { trigger: scene, start: 'top 78%', once: true },
      })
      gsap.fromTo(scene.querySelector('.journey-artwork'),
        { autoAlpha: 0.55, scale: 0.94, rotateY: index % 2 ? 8 : -8 },
        { autoAlpha: 1, scale: 1, rotateY: 0, duration: 0.8, ease: 'power2.out',
          scrollTrigger: { trigger: scene, start: 'top 82%', once: true } },
      )
    })
    gsap.from('.menu-note', {
      autoAlpha: 0, y: 10, duration: 0.48, ease: 'power2.out',
      scrollTrigger: { trigger: '.menu-note', start: 'top 92%', once: true },
    })

    gsap.utils.toArray('.story, .visit').forEach((section) => {
      const targets = section.querySelectorAll('.section-kicker, h2, p, a, .story__stats > div, .visit-card')
      gsap.from(targets, {
        autoAlpha: 0, y: 18, duration: 0.58, stagger: 0.07, ease: 'power2.out',
        scrollTrigger: { trigger: section, start: 'top 78%', once: true },
      })
    })
    gsap.from('.manifesto__content > *, .manifesto__side, .manifesto__caption > *', {
      autoAlpha: 0, y: 16, duration: 0.56, stagger: 0.08, ease: 'power2.out',
      scrollTrigger: { trigger: '.manifesto', start: 'top 78%', once: true },
    })
    gsap.from('.ticker', {
      autoAlpha: 0, y: 8, duration: 0.48, ease: 'power2.out',
      scrollTrigger: { trigger: '.ticker', start: 'top 92%', once: true },
    })
    gsap.from('.closing > *', {
      autoAlpha: 0, y: 14, duration: 0.55, stagger: 0.08, ease: 'power2.out',
      scrollTrigger: { trigger: '.closing', start: 'top 88%', once: true },
    })

    ScrollTrigger.create({
      trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.65,
      onUpdate: (self) => sceneApi?.setScrollProgress(self.progress),
    })
    ScrollTrigger.create({
      trigger: '.hero', start: 'top bottom', end: 'bottom top',
      onToggle: (self) => document.querySelector('.hero')?.classList.toggle('is-art-active', self.isActive),
    })
    ScrollTrigger.create({
      trigger: '.coffee-journey', start: 'top bottom', end: 'bottom top',
      onToggle: (self) => document.querySelector('.coffee-journey')?.classList.toggle('is-art-active', self.isActive),
    })

    gsap.utils.toArray('.button, .menu-select, .header-cta, .drink-viewer__close').forEach((element) => {
      const moveY = gsap.quickTo(element, 'y', { duration: 0.2, ease: 'power2.out' })
      element.addEventListener('mouseenter', () => moveY(-2))
      element.addEventListener('mouseleave', () => moveY(0))
    })
  }, document.body)

  ScrollTrigger.refresh()
  return () => {
    context.revert()
    offerTrack?.removeEventListener('offerchange', animateOffer)
  }
}
