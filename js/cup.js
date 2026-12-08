import { CanvasTexture, CatmullRomCurve3, CircleGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'

const DRINKS = {
  espresso: {
    label: 'Эспрессо', height: 0.98, radius: 0.57, inner: 0.49, foot: 0.33,
    glaze: 0xe7dfc8, coffee: 0x321a11, crema: 0xb86c32, foam: false,
  },
  flatWhite: {
    label: 'Флэт уайт', height: 1.16, radius: 0.63, inner: 0.54, foot: 0.37,
    glaze: 0xdbe0c6, coffee: 0x382016, crema: 0xc07b43, foam: true,
  },
  seasonalLatte: {
    label: 'Латте недели', height: 1.36, radius: 0.61, inner: 0.52, foot: 0.35,
    glaze: 0xd4b689, coffee: 0x49271a, crema: 0xb67a42, foam: true,
  },
  matcha: { label: 'Матча-латте', height: 1.18, radius: 0.62, inner: 0.53, foot: 0.36, glaze: 0xe2dfc9, coffee: 0x78914a, crema: 0xa6b86d, foam: true },
  cocoa: { label: 'Горячий шоколад', height: 1.22, radius: 0.62, inner: 0.53, foot: 0.36, glaze: 0xcbb99c, coffee: 0x482519, crema: 0x805039, foam: true },
}

function makeGlaze(color) {
  return new MeshPhysicalMaterial({
    color,
    roughness: 0.19,
    metalness: 0.025,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.25,
  })
}

function addLatteArt(group, radius, y, color = 0xf0dfbb) {
  const milk = new MeshStandardMaterial({ color, roughness: 0.42 })
  const center = new Mesh(new SphereGeometry(radius * 0.1, 16, 10), milk)
  center.position.set(0, y + 0.009, 0)
  center.scale.set(1, 0.12, 1)
  group.add(center)

  for (let i = 0; i < 4; i += 1) {
    const t = (i + 1) / 5
    const curve = new CatmullRomCurve3([
      new Vector3(-radius * 0.58, y + 0.012, -radius * t),
      new Vector3(-radius * 0.26, y + 0.014, -radius * t * 0.28),
      new Vector3(0, y + 0.015, 0),
      new Vector3(radius * 0.25, y + 0.014, radius * t * 0.3),
      new Vector3(radius * 0.56, y + 0.012, radius * t),
    ])
    group.add(new Mesh(new TubeGeometry(curve, 18, radius * 0.018, 5, false), milk))
  }
  const leaf = new Mesh(new TorusGeometry(radius * 0.23, radius * 0.018, 5, 28), milk)
  leaf.rotation.x = Math.PI / 2
  leaf.position.set(0, y + 0.013, 0)
  leaf.scale.set(0.65, 1.35, 1)
  group.add(leaf)
}

export function createCup(drinkId, segments = 48) {
  const drink = DRINKS[drinkId] ?? DRINKS.flatWhite
  const cup = new Group()
  const h = drink.height
  const outer = drink.radius
  const inner = drink.inner
  const profile = [
    new Vector2(0, 0.055),
    new Vector2(drink.foot * 0.83, 0.055),
    new Vector2(drink.foot, 0.095),
    new Vector2(outer * 0.91, h * 0.19),
    new Vector2(outer * 0.985, h * 0.78),
    new Vector2(outer, h * 0.96),
    new Vector2(outer * 0.98, h),
    new Vector2(inner * 0.96, h),
    new Vector2(inner * 0.95, h * 0.96),
    new Vector2(inner * 0.84, h * 0.67),
    new Vector2(inner * 0.68, h * 0.28),
    new Vector2(0, h * 0.22),
  ]
  const body = new Mesh(new LatheGeometry(profile, segments), makeGlaze(drink.glaze))
  body.castShadow = true
  body.receiveShadow = true

  // The handle sits behind the vessel, so the join looks glazed into the cup.
  const handle = new Mesh(
    new TorusGeometry(h * 0.235, h * 0.068, 16, 48, Math.PI * 2),
    makeGlaze(drink.glaze),
  )
  handle.position.set(outer * 0.99, h * 0.53, -0.035)
  handle.scale.set(0.96, 1.02, 0.82)

  const rim = new Mesh(
    new TorusGeometry((outer + inner) * 0.49, 0.026, 10, segments),
    new MeshPhysicalMaterial({ color: drink.glaze, roughness: 0.15, clearcoat: 0.8 }),
  )
  rim.rotation.x = Math.PI / 2
  rim.position.y = h * 0.992

  const foot = new Mesh(
    new TorusGeometry(drink.foot * 0.89, 0.022, 8, segments),
    new MeshStandardMaterial({ color: drink.glaze, roughness: 0.28 }),
  )
  foot.rotation.x = Math.PI / 2
  foot.position.y = 0.09

  cup.add(handle, body, rim, foot)

  const glazeHighlight = new CatmullRomCurve3([
    new Vector3(-outer * 0.54, h * 0.3, outer * 0.82),
    new Vector3(-outer * 0.48, h * 0.54, outer * 0.91),
    new Vector3(-outer * 0.43, h * 0.78, outer * 0.9),
  ])
  cup.add(new Mesh(
    new TubeGeometry(glazeHighlight, 20, 0.012, 6, false),
    new MeshBasicMaterial({ color: 0xfff9df, transparent: true, opacity: 0.22, depthWrite: false }),
  ))

  const coffeeY = h * 0.955
  const coffeeRadius = inner * 0.95
  const coffee = new Mesh(
    new CircleGeometry(coffeeRadius, segments),
    new MeshPhysicalMaterial({
      color: drink.coffee,
      roughness: drink.foam ? 0.29 : 0.22,
      clearcoat: 0.26,
    }),
  )
  coffee.name = 'coffee-surface'
  coffee.rotation.x = -Math.PI / 2
  coffee.position.y = coffeeY
  cup.add(coffee)

  const crema = new Mesh(
    new TorusGeometry(coffeeRadius * 0.91, 0.018, 6, segments),
    new MeshStandardMaterial({ color: drink.crema, roughness: 0.34 }),
  )
  crema.name = 'coffee-crema'
  crema.rotation.x = Math.PI / 2
  crema.position.y = coffeeY + 0.004
  cup.add(crema)

  if (drink.foam) {
    const latteArt = new Group()
    latteArt.name = 'latte-art'
    addLatteArt(latteArt, coffeeRadius, coffeeY + 0.007, drinkId === 'seasonalLatte' ? 0xf1dfbd : 0xf4ead5)
    cup.add(latteArt)
    cup.userData.latteArt = latteArt
  }
  cup.userData.crema = crema

  const band = new Mesh(
    new TorusGeometry(outer * 0.94, 0.008, 5, segments),
    new MeshStandardMaterial({ color: 0xb7ad8a, metalness: 0.35, roughness: 0.3 }),
  )
  band.rotation.x = Math.PI / 2
  band.position.y = h * 0.2
  cup.add(band)

  return cup
}

function makeBrandMarkTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')
  context.clearRect(0, 0, 128, 128)
  context.beginPath()
  context.arc(64, 64, 52, 0, Math.PI * 2)
  context.fillStyle = '#173b2c'
  context.fill()
  context.lineWidth = 3
  context.strokeStyle = '#d8e6a1'
  context.stroke()
  context.beginPath()
  context.arc(64, 64, 44, 0, Math.PI * 2)
  context.lineWidth = 1
  context.strokeStyle = 'rgba(243,240,229,.5)'
  context.stroke()
  context.fillStyle = '#f3f0e5'
  context.font = '600 66px Georgia, serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText('N', 64, 66)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function createBrandCup(segments = 64) {
  const cup = createCup('flatWhite', segments)
  cup.name = 'NOVA signature cup'
  const markTexture = makeBrandMarkTexture()
  const mark = new Mesh(
    new PlaneGeometry(0.205, 0.205),
    new MeshBasicMaterial({ map: markTexture, transparent: true, depthWrite: false, toneMapped: false }),
  )
  mark.name = 'NOVA ceramic mark'
  mark.position.set(0, 0.62, 0.608)
  cup.add(mark)

  const cremaMotion = new Group()
  cremaMotion.name = 'moving crema highlights'
  cremaMotion.position.y = 1.116
  for (const [radius, arc, color, opacity] of [
    [0.24, Math.PI * 1.35, 0xe7ac70, 0.2],
    [0.17, Math.PI * 1.05, 0xf0c18c, 0.12],
  ]) {
    const highlight = new Mesh(
      new TorusGeometry(radius, 0.008, 5, 28, arc),
      new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false }),
    )
    highlight.rotation.x = Math.PI / 2
    cremaMotion.add(highlight)
  }
  cup.add(cremaMotion)
  cup.userData.cremaMotion = cremaMotion

  const steam = new Group()
  steam.name = 'coffee-steam'
  const steamMaterial = new MeshBasicMaterial({ color: 0xf3f0e5, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false })
  for (const [index, x] of [-0.12, 0, 0.12].entries()) {
    const curve = new CatmullRomCurve3([
      new Vector3(x, 1.18, 0.62),
      new Vector3(x - 0.025, 1.28, 0.62),
      new Vector3(x + (index === 1 ? 0.035 : -0.015), 1.38, 0.62),
      new Vector3(x - 0.01, 1.49, 0.62),
    ])
    const wisp = new Mesh(new TubeGeometry(curve, 18, 0.008, 5, false), steamMaterial.clone())
    wisp.name = `coffee-steam-${index + 1}`
    steam.add(wisp)
  }
  cup.add(steam)
  cup.userData.steam = steam
  cup.userData.ownedTextures = [markTexture]
  return cup
}

function wedgeLayer(group, width, depth, y, height, color, bevel = 0.025, material = null) {
  const shape = new Shape()
  shape.moveTo(-width * 0.45, -depth * 0.34)
  shape.quadraticCurveTo(-width * 0.5, -depth * 0.48, -width * 0.36, -depth * 0.48)
  shape.lineTo(width * 0.36, -depth * 0.48)
  shape.quadraticCurveTo(width * 0.5, -depth * 0.48, width * 0.45, -depth * 0.34)
  shape.lineTo(width * 0.08, depth * 0.38)
  shape.quadraticCurveTo(0, depth * 0.51, -width * 0.08, depth * 0.38)
  shape.lineTo(-width * 0.45, -depth * 0.34)
  shape.closePath()
  const geometry = new ExtrudeGeometry(shape, {
    depth: height, bevelEnabled: true, bevelSegments: 3, steps: 1,
    bevelSize: bevel, bevelThickness: bevel, curveSegments: 5,
  })
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, y, 0)
  const mesh = new Mesh(geometry, material ?? new MeshStandardMaterial({ color, roughness: 0.48 }))
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)
  return y + height
}

export function createCake() {
  const cake = new Group()
  const plate = new Mesh(new CylinderGeometry(0.99, 0.94, 0.075, 56), new MeshPhysicalMaterial({ color: 0xe9e3ce, roughness: 0.22, clearcoat: 0.5 }))
  plate.position.y = 0.08
  plate.castShadow = true
  cake.add(plate)
  const rim = new Mesh(new TorusGeometry(0.9, 0.014, 8, 56), new MeshStandardMaterial({ color: 0xc9c2ab, roughness: 0.3 }))
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.12
  cake.add(rim)

  let y = 0.125
  const jam = new MeshPhysicalMaterial({ color: 0xa94442, roughness: 0.28, clearcoat: 0.22 })
  const cream = new MeshPhysicalMaterial({ color: 0xffefd2, roughness: 0.32 })
  const glaze = new MeshPhysicalMaterial({ color: 0x48271d, roughness: 0.2, clearcoat: 0.78, clearcoatRoughness: 0.16 })
  y = wedgeLayer(cake, 1.62, 1.58, y, 0.22, 0xc98648, 0.022)
  y = wedgeLayer(cake, 1.58, 1.52, y, 0.07, 0xffe6bd, 0.012, cream)
  y = wedgeLayer(cake, 1.55, 1.49, y, 0.045, 0xa94442, 0.008, jam)
  y = wedgeLayer(cake, 1.53, 1.46, y, 0.2, 0xd69555, 0.02)
  y = wedgeLayer(cake, 1.5, 1.42, y, 0.075, 0xffedcf, 0.012, cream)
  y = wedgeLayer(cake, 1.48, 1.39, y, 0.19, 0xc98447, 0.02)
  y = wedgeLayer(cake, 1.47, 1.38, y, 0.06, 0x48271d, 0.012, glaze)

  const berryMaterial = new MeshPhysicalMaterial({ color: 0xb8423d, roughness: 0.27, clearcoat: 0.5 })
  const berryPositions = [[0, -0.39, 0.098], [-0.17, -0.2, 0.072], [0.17, -0.2, 0.072]]
  for (const [x, z, size] of berryPositions) {
    const berry = new Mesh(new SphereGeometry(size, 18, 14), berryMaterial)
    berry.position.set(x, y + size * 0.58, z)
    berry.scale.set(0.9, 1.12, 0.9)
    berry.castShadow = true
    cake.add(berry)
  }
  const creamTip = new Mesh(new SphereGeometry(0.085, 16, 12), cream)
  creamTip.position.set(0, y + 0.05, -0.25)
  creamTip.scale.set(0.9, 0.72, 0.9)
  cake.add(creamTip)
  const leaf = new Mesh(new SphereGeometry(0.065, 14, 10), new MeshStandardMaterial({ color: 0x67764a, roughness: 0.52 }))
  leaf.position.set(0.1, y + 0.115, -0.4)
  leaf.scale.set(1.45, 0.24, 0.58)
  leaf.rotation.z = -0.25
  cake.add(leaf)

  const crumbMaterial = new MeshStandardMaterial({ color: 0xe2ad6d, roughness: 0.72 })
  for (const [x, z, size] of [[-0.55, 0.28, 0.026], [0.54, 0.2, 0.022], [-0.43, -0.13, 0.018], [0.4, -0.03, 0.02]]) {
    const crumb = new Mesh(new SphereGeometry(size, 8, 6), crumbMaterial)
    crumb.position.set(x, y - 0.19, z)
    cake.add(crumb)
  }
  return cake
}

export function createSmoothie() {
  const drink = new Group()
  const glassMaterial = new MeshPhysicalMaterial({ color: 0xf2f1e7, roughness: 0.12, transmission: 0.72, transparent: true, opacity: 0.3, thickness: 0.12, clearcoat: 0.9 })
  const glass = new Mesh(new CylinderGeometry(0.44, 0.33, 1.24, 40, 1, true), glassMaterial)
  glass.position.y = 0.67
  drink.add(glass)
  const smoothie = new Mesh(new CylinderGeometry(0.405, 0.3, 0.94, 40), new MeshPhysicalMaterial({ color: 0xb84d59, roughness: 0.34, clearcoat: 0.18 }))
  smoothie.position.y = 0.58
  smoothie.castShadow = true
  drink.add(smoothie)

  const berryMaterial = new MeshPhysicalMaterial({ color: 0x9f303c, roughness: 0.32, clearcoat: 0.38 })
  const berryPositions = [[-0.14, 0.62, 0.34, 0.92], [0.12, 0.76, 0.36, 1.08], [-0.04, 0.91, 0.38, 0.88]]
  for (const [x, y, z, size] of berryPositions) {
    const berry = new Mesh(new SphereGeometry(0.092, 20, 16), berryMaterial)
    berry.position.set(x, y, z)
    berry.scale.set(0.9 * size, 1.08 * size, 0.66 * size)
    berry.castShadow = true
    drink.add(berry)
    const leaf = new Mesh(new SphereGeometry(0.034, 12, 8), new MeshStandardMaterial({ color: 0x72874d, roughness: 0.5 }))
    leaf.position.set(x, y + 0.075 * size, z)
    leaf.scale.set(1.3, 0.3, 0.7)
    drink.add(leaf)
  }
  const top = new Mesh(new CircleGeometry(0.397, 40), new MeshStandardMaterial({ color: 0xd17875, roughness: 0.5 }))
  top.rotation.x = -Math.PI / 2
  top.position.y = 1.06
  drink.add(top)
  const rim = new Mesh(new TorusGeometry(0.43, 0.025, 8, 40), new MeshPhysicalMaterial({ color: 0xf8f2df, roughness: 0.16, clearcoat: 0.8 }))
  rim.rotation.x = Math.PI / 2
  rim.position.y = 1.29
  drink.add(rim)
  const straw = new Mesh(new CylinderGeometry(0.035, 0.035, 0.78, 12), new MeshStandardMaterial({ color: 0xd8e69a, roughness: 0.3 }))
  straw.position.set(0.17, 1.48, 0)
  straw.rotation.z = -0.15
  drink.add(straw)
  return drink
}

export function getDrinkLabel(drinkId) {
  return (DRINKS[drinkId] ?? DRINKS.flatWhite).label
}
