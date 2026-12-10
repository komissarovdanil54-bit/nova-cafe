import { ACESFilmicToneMapping, Box3, CanvasTexture, DirectionalLight, EquirectangularReflectionMapping, Group, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, PointLight, Scene, SRGBColorSpace, Timer, Vector3, WebGLRenderer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import brandCupUrl from '../assets/models/nova-coffee-cup-v3.glb?url'
import { createBrandCup, createCake, createCup, createSmoothie, getDrinkLabel } from './cup.js'

const DRINK_IDS = ['espresso', 'flatWhite', 'seasonalLatte', 'cake', 'matcha', 'cocoa', 'berrySmoothie']

function makeEnvironment() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const context = canvas.getContext('2d')
  const gradient = context.createLinearGradient(0, 0, 0, canvas.height)
  gradient.addColorStop(0, '#29372b')
  gradient.addColorStop(0.42, '#9b9b76')
  gradient.addColorStop(0.68, '#4b5e43')
  gradient.addColorStop(1, '#18281f')
  context.fillStyle = gradient
  context.fillRect(0, 0, canvas.width, canvas.height)
  for (const [x, y, w, h, color] of [
    [35, 40, 62, 128, 'rgba(255,244,208,.72)'],
    [212, 25, 30, 151, 'rgba(255,255,235,.38)'],
    [375, 53, 78, 105, 'rgba(216,244,106,.32)'],
    [456, 20, 20, 165, 'rgba(255,255,245,.45)'],
  ]) {
    const glow = context.createRadialGradient(x + w / 2, y + h / 2, 1, x + w / 2, y + h / 2, w)
    glow.addColorStop(0, color)
    glow.addColorStop(1, 'rgba(255,255,255,0)')
    context.fillStyle = glow
    context.fillRect(x - w, y - h, w * 3, h * 3)
  }
  const texture = new CanvasTexture(canvas)
  texture.mapping = EquirectangularReflectionMapping
  texture.colorSpace = SRGBColorSpace
  return texture
}

function makeSoftShadow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(64, 64, 6, 64, 64, 62)
  gradient.addColorStop(0, 'rgba(0,0,0,.4)')
  gradient.addColorStop(0.45, 'rgba(0,0,0,.17)')
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)
  const texture = new CanvasTexture(canvas)
  const shadow = new Mesh(
    new PlaneGeometry(2.1, 0.94),
    new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0.68 }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, 0.018, 0.05)
  return shadow
}

function disposeObject(object) {
  object.userData?.ownedTextures?.forEach((texture) => texture.dispose())
  object.traverse((child) => {
    child.geometry?.dispose()
    if (Array.isArray(child.material)) child.material.forEach((material) => material.dispose())
    else child.material?.dispose()
  })
}

export function initScene() {
  const host = document.querySelector('#cup-stage')
  if (!host) return { setDrink: () => {} }
  const loadingStatus = host.querySelector('#cup-loading')

  const decorLayer = host.querySelector('.model-decor')
  let decorTimer = 0
  let decorVersion = 0
  const setDecor = (drinkId, immediate = false) => {
    if (!decorLayer) return
    window.clearTimeout(decorTimer)
    decorVersion += 1
    const version = decorVersion
    const apply = () => {
      if (version !== decorVersion) return
      decorLayer.dataset.drink = drinkId
      decorLayer.classList.remove('is-changing')
      decorLayer.classList.add('is-visible')
    }
    if (immediate) apply()
    else {
      decorLayer.classList.remove('is-visible')
      decorLayer.classList.add('is-changing')
      decorTimer = window.setTimeout(apply, 170)
    }
  }

  let renderer
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    host.classList.add('cup-stage--fallback', 'cup-stage--unavailable')
    if (loadingStatus) {
      loadingStatus.textContent = '3D-модель временно недоступна'
      loadingStatus.classList.add('cup-loading--error')
    }
    const setDrink = (drinkId) => {
      if (!DRINK_IDS.includes(drinkId)) return false
      host.classList.toggle('cup-stage--cake', drinkId === 'cake')
      host.classList.toggle('cup-stage--smoothie', drinkId === 'berrySmoothie')
      setDecor(drinkId)
      return true
    }
    return { setDrink, showBrandCup: () => setDrink('flatWhite') }
  }

  const scene = new Scene()
  scene.environment = makeEnvironment()
  const camera = new OrthographicCamera(-1.6, 1.6, 1.4, -1.4, 0.1, 30)
  camera.position.set(0, 2.05, 5)
  camera.lookAt(0, 0.78, 0)
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 640 ? 1.25 : 1.5))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.18
  renderer.domElement.className = 'cup-canvas'
  renderer.domElement.setAttribute('role', 'img')
  renderer.domElement.setAttribute('aria-label', 'Интерактивная керамическая чашка выбранного напитка')
  host.prepend(renderer.domElement)

  scene.add(new HemisphereLight(0xfff5dc, 0x304233, 2.15))
  const key = new DirectionalLight(0xfff4da, 3.2)
  key.position.set(-3.2, 4.5, 4.2)
  scene.add(key)
  const fill = new DirectionalLight(0xd8f46a, 1.25)
  fill.position.set(3.2, 1.8, 2.6)
  scene.add(fill)
  const rim = new DirectionalLight(0xffffff, 2.1)
  rim.position.set(1.7, 3.4, -3)
  scene.add(rim)
  const warmGlow = new PointLight(0xffc98d, 5.2, 4.8, 2)
  warmGlow.position.set(-1.45, 1.65, 1.8)
  scene.add(warmGlow)
  const limeGlow = new PointLight(0xd8f46a, 2.8, 4.2, 2)
  limeGlow.position.set(1.55, 1.15, -1.35)
  scene.add(limeGlow)
  scene.add(makeSoftShadow())

  const brandRoot = new Group()
  brandRoot.position.y = 0.12
  brandRoot.visible = false
  scene.add(brandRoot)
  let brandCup = createBrandCup(window.innerWidth < 640 ? 48 : 64)
  brandCup.position.y = 0.035
  brandCup.rotation.y = -0.16
  brandCup.scale.setScalar(1.18)
  brandRoot.add(brandCup)
  let brandScale = 1.18
  let brandYaw = -0.16
  let brandCupReady = false

  // Keep the old cup hidden; only the supplied GLB is ever shown on the homepage.
  new GLTFLoader().load(brandCupUrl, (gltf) => {
    const source = gltf.scene
    source.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(source)
    const dimensions = bounds.getSize(new Vector3())
    if (bounds.isEmpty() || dimensions.y <= 0) {
      console.error('Новая модель чашки NOVA не содержит видимой геометрии.')
      return
    }

    const steam = brandCup.userData.steam
    const cremaMotion = brandCup.userData.cremaMotion
    brandCup.remove(steam, cremaMotion)
    disposeObject(brandCup)

    const normalization = 1.2 / dimensions.y
    source.scale.setScalar(normalization)
    source.position.set(
      -(bounds.min.x + bounds.max.x) * 0.5 * normalization,
      -bounds.min.y * normalization,
      -(bounds.min.z + bounds.max.z) * 0.5 * normalization,
    )

    const replacement = new Group()
    replacement.name = 'NOVA supplied hero cup v3'
    replacement.position.y = 0.035
    replacement.scale.setScalar(1.18)
    replacement.userData.steam = steam
    replacement.userData.cremaMotion = cremaMotion
    replacement.add(source)
    if (steam) replacement.add(steam)
    if (cremaMotion) replacement.add(cremaMotion)

    brandRoot.remove(brandCup)
    brandCup = replacement
    brandScale = 1.18
    // The supplied model's handle sits on its rear Z axis; turn it into view.
    brandYaw = -Math.PI / 2
    brandCupReady = true
    brandRoot.visible = isBrandCup
    host.classList.remove('cup-stage--loading', 'cup-stage--unavailable')
    loadingStatus?.remove()
    brandRoot.add(brandCup)
    requestRender()
  }, undefined, (error) => {
    console.error('Не удалось загрузить новую чашку NOVA:', error)
    if (loadingStatus) {
      loadingStatus.textContent = 'Не удалось загрузить чашку NOVA'
      loadingStatus.classList.add('cup-loading--error')
      loadingStatus.hidden = !isBrandCup
    }
  })

  const modelRoot = new Group()
  modelRoot.position.y = 0.12
  modelRoot.visible = false
  scene.add(modelRoot)
  let model = null
  let activeDrink = ''
  let isBrandCup = true
  let baseScale = 0.91
  let scaleIn = 1
  let requestRender = () => {}
  const setDrink = (drinkId, immediateDecor = false) => {
    if (!DRINK_IDS.includes(drinkId)) return false
    if (drinkId === activeDrink && model && !isBrandCup) {
      brandRoot.visible = false
      modelRoot.visible = true
      return true
    }
    activeDrink = drinkId
    isBrandCup = false
    brandRoot.visible = false
    if (loadingStatus) loadingStatus.hidden = true
    modelRoot.visible = true
    setDecor(drinkId, immediateDecor)
    host.classList.toggle('cup-stage--cake', drinkId === 'cake')
    host.classList.toggle('cup-stage--smoothie', drinkId === 'berrySmoothie')
    if (model) {
      modelRoot.remove(model)
      disposeObject(model)
    }
    model = drinkId === 'cake' ? createCake() : drinkId === 'berrySmoothie' ? createSmoothie() : createCup(drinkId, window.innerWidth < 640 ? 32 : 48)
    model.position.y = 0.06
    model.rotation.y = -0.16
    baseScale = drinkId === 'cake' ? 0.88 : drinkId === 'berrySmoothie' ? 0.86 : 0.91
    model.scale.setScalar(baseScale * 0.91)
    modelRoot.add(model)
    scaleIn = 0.91
    const modelName = drinkId === 'cake' ? 'пирожного дня' : drinkId === 'berrySmoothie' ? 'ягодного смузи' : getDrinkLabel(drinkId).toLocaleLowerCase('ru-RU')
    renderer.domElement.setAttribute('aria-label', 'Интерактивная 3D-модель: ' + modelName)
    requestRender()
    return true
  }
  const showBrandCup = () => {
    isBrandCup = true
    brandRoot.visible = brandCupReady
    modelRoot.visible = false
    scaleIn = 1
    if (loadingStatus) loadingStatus.hidden = brandCupReady
    setDecor('flatWhite', true)
    host.classList.remove('cup-stage--cake', 'cup-stage--smoothie')
    renderer.domElement.setAttribute('aria-label', 'Интерактивная 3D-модель: фирменная чашка NOVA')
    requestRender()
    return true
  }
  setDecor('flatWhite', true)
  renderer.domElement.setAttribute('aria-label', 'Интерактивная 3D-модель: фирменная чашка NOVA')
  host.classList.add('cup-stage--webgl')

  const pointer = { x: 0, y: 0 }
  const currentPointer = { x: 0, y: 0 }
  const drag = { active: false, lastX: 0, lastY: 0, yaw: 0, pitch: 0 }
  const currentDrag = { yaw: 0, pitch: 0 }
  const onPointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    drag.active = true
    drag.lastX = event.clientX
    drag.lastY = event.clientY
    host.setPointerCapture?.(event.pointerId)
    requestRender()
  }
  const onPointerMove = (event) => {
    const rect = host.getBoundingClientRect()
    pointer.x = MathUtils.clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1)
    pointer.y = MathUtils.clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1)
    if (drag.active) {
      drag.yaw = MathUtils.clamp(drag.yaw + (event.clientX - drag.lastX) / rect.width * 2.4, -1.35, 1.35)
      drag.pitch = MathUtils.clamp(drag.pitch + (event.clientY - drag.lastY) / rect.height * 1.6, -0.34, 0.34)
      drag.lastX = event.clientX
      drag.lastY = event.clientY
    }
    requestRender()
  }
  const onPointerUp = () => {
    drag.active = false
    requestRender()
  }
  const onPointerLeave = () => {
    pointer.x = 0
    pointer.y = 0
    drag.yaw = 0
    drag.pitch = 0
    requestRender()
  }
  host.addEventListener('pointerdown', onPointerDown)
  host.addEventListener('pointermove', onPointerMove, { passive: true })
  host.addEventListener('pointerup', onPointerUp)
  host.addEventListener('pointercancel', onPointerUp)
  host.addEventListener('lostpointercapture', onPointerUp)
  host.addEventListener('pointerleave', onPointerLeave)

  const resize = () => {
    const width = Math.max(1, host.clientWidth)
    const height = Math.max(1, host.clientHeight)
    const aspect = width / height
    const viewHeight = isBrandCup
      ? window.innerWidth < 640 ? 2.65 : 2.45
      : window.innerWidth < 640 ? 2.85 : 2.75
    camera.left = -viewHeight * aspect * 0.5
    camera.right = viewHeight * aspect * 0.5
    camera.top = viewHeight * 0.5
    camera.bottom = -viewHeight * 0.5
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    requestRender()
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(host)
  resize()

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const timer = new Timer()
  timer.connect(document)
  let frameId = 0
  let scrollProgress = 0
  let isInView = typeof IntersectionObserver === 'undefined'
  const render = () => {
    frameId = 0
    if (!isInView || document.hidden) return
    const time = timer.update().getElapsed()
    if (reduceMotion) {
      currentPointer.x = pointer.x
      currentPointer.y = pointer.y
      currentDrag.yaw = drag.yaw
      currentDrag.pitch = drag.pitch
    } else {
      currentPointer.x += (pointer.x - currentPointer.x) * 0.15
      currentPointer.y += (pointer.y - currentPointer.y) * 0.15
      currentDrag.yaw += (drag.yaw - currentDrag.yaw) * 0.11
      currentDrag.pitch += (drag.pitch - currentDrag.pitch) * 0.11
    }
    const activeRoot = isBrandCup ? brandRoot : modelRoot
    const activeModel = isBrandCup ? brandCup : model
    activeRoot.rotation.y = -scrollProgress * 0.12
    activeRoot.position.y = 0.12 + scrollProgress * 0.04
    if (activeModel) {
      scaleIn = reduceMotion ? 1 : scaleIn + (1 - scaleIn) * 0.055
      activeModel.scale.setScalar((isBrandCup ? brandScale : baseScale) * scaleIn)
      const autoMotion = reduceMotion ? 0 : 1
      activeModel.rotation.y = (isBrandCup ? brandYaw : 0) + Math.sin(time * (isBrandCup ? 0.3 : 0.38)) * (isBrandCup ? 0.045 : 0.3) * autoMotion + currentPointer.x * (isBrandCup ? 0.2 : 0.62) + currentDrag.yaw
      activeModel.rotation.x = currentPointer.y * (isBrandCup ? 0.11 : 0.34) + currentDrag.pitch
      activeModel.rotation.z = -currentPointer.x * (isBrandCup ? 0.045 : 0.2)
      activeModel.position.x = currentPointer.x * (isBrandCup ? 0.055 : 0.16)
      activeModel.position.y = (isBrandCup ? 0.035 : 0.06) + (reduceMotion ? 0 : Math.sin(time * (isBrandCup ? 0.72 : 0.9)) * (isBrandCup ? 0.045 : 0.025)) - currentPointer.y * (isBrandCup ? 0.045 : 0.11)
      if (isBrandCup) {
        if (activeModel.userData.latteArt && !reduceMotion) activeModel.userData.latteArt.rotation.y = Math.sin(time * 0.35) * 0.018
        if (activeModel.userData.cremaMotion && !reduceMotion) activeModel.userData.cremaMotion.rotation.y = Math.sin(time * 0.24) * 0.055
        activeModel.userData.steam?.children.forEach((wisp, index) => {
          if (reduceMotion) return
          const phase = (time * 0.13 + index / 3) % 1
          wisp.position.y = phase * 0.12
          wisp.material.opacity = Math.sin(phase * Math.PI) * 0.34
        })
      }
    }
    renderer.render(scene, camera)
    if (!reduceMotion) frameId = window.requestAnimationFrame(render)
  }
  requestRender = () => {
    if (isInView && !document.hidden && !frameId) frameId = window.requestAnimationFrame(render)
  }
  const syncRenderLoop = () => {
    const shouldRender = isInView && !document.hidden
    host.classList.toggle('is-rendering', shouldRender)
    if (shouldRender) requestRender()
    else if (!shouldRender && frameId) {
      window.cancelAnimationFrame(frameId)
      frameId = 0
    }
  }
  const visibilityObserver = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
    isInView = entries.some((entry) => entry.isIntersecting)
    syncRenderLoop()
  }, { rootMargin: '0px' })
  visibilityObserver?.observe(host)
  const onDocumentVisibility = () => syncRenderLoop()
  document.addEventListener('visibilitychange', onDocumentVisibility)
  syncRenderLoop()

  return {
    setDrink,
    showBrandCup,
    modelRoot: brandRoot,
    setScrollProgress(progress) { scrollProgress = MathUtils.clamp(progress, 0, 1) },
    dispose() {
      window.clearTimeout(decorTimer)
      window.cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      visibilityObserver?.disconnect()
      document.removeEventListener('visibilitychange', onDocumentVisibility)
      host.removeEventListener('pointerdown', onPointerDown)
      host.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerup', onPointerUp)
      host.removeEventListener('pointercancel', onPointerUp)
      host.removeEventListener('lostpointercapture', onPointerUp)
      host.removeEventListener('pointerleave', onPointerLeave)
      renderer.dispose()
      timer.dispose()
      scene.environment?.dispose()
      if (model) disposeObject(model)
      disposeObject(brandCup)
    },
  }
}
