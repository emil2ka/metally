import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { INK, GRAD, toon, metal, matcapTex, mesh, rbox, canvasTex, plate, tween, outBack } from './toon.js'
import { buildBox, pedestal, wallSign, blob, ROOM } from './box.js'

// общие детали комнат-витрин: жители, столы, банки, наковальня, тигель, частицы

export const Y0 = -ROOM
export const V = (a) => new THREE.Vector3(...a)

export function textTex(w, h, draw) {
  return canvasTex(w, h, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = INK
    draw(g, w, h)
  })
}

// наклейка с надписью, шрифт сам ужимается под ширину
export function sticker(text, { w = 1.6, h = 0.6, bg = '#FFF8EE', fg = INK, px = 200 } = {}) {
  const cw = Math.round(w * px), ch = Math.round(h * px)
  return plate(w, h, textTex(cw, ch, (c) => {
    c.fillStyle = bg
    c.strokeStyle = INK
    c.lineWidth = Math.max(6, ch * 0.07)
    c.beginPath(); c.roundRect(4, 4, cw - 8, ch - 8, ch * 0.32); c.fill(); c.stroke()
    c.fillStyle = fg
    let size = ch * 0.56
    const font = () => (c.font = `1000 ${size}px 'Nunito Variable'`)
    font()
    while (c.measureText(text).width > cw - ch * 0.45 && size > 10) { size -= 2; font() }
    c.fillText(text, cw / 2, ch / 2 + size * 0.06)
  }))
}

// металл, который можно перекрашивать: светлый matcap умножается на цвет
const NEUTRAL = matcapTex('#F2F2F2')
export const tintMetal = (color) => new THREE.MeshMatcapMaterial({ matcap: NEUTRAL, color })

export const glowTex = canvasTex(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,226,90,1)')
  r.addColorStop(0.3, 'rgba(255,196,40,.7)')
  r.addColorStop(1, 'rgba(255,180,30,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
})

// ---------- комок с неровной поверхностью (самородок, капля) ----------
function hash(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) }
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const xf = x - xi, yf = y - yi, zf = z - zi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf)
  const L = (a, b, k) => a + (b - a) * k
  const h = (a, b, c) => hash(xi + a, yi + b, zi + c)
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w)
}
export function lumpGeo(seed = 0, detail = 4, amp = 0.8) {
  let g = new THREE.IcosahedronGeometry(1, detail)
  g.deleteAttribute('normal'); g.deleteAttribute('uv')
  g = mergeVertices(g)
  const p = g.attributes.position, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize()
    const n = vnoise(v.x * 1.3 + seed, v.y * 1.3, v.z * 1.3) * 0.55 + vnoise(v.x * 2.7, v.y * 2.7, v.z * 2.7 + 5 + seed) * 0.3 - 0.42
    v.multiplyScalar(1 + n * amp)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

// где поверхность тела спереди (чтобы глаза и щёки легли точно на неё)
const rc = new THREE.Raycaster()
function surfaceZ(geo, x, y) {
  rc.set(new THREE.Vector3(x, y, 20), new THREE.Vector3(0, 0, -1))
  const hit = rc.intersectObject(new THREE.Mesh(geo, new THREE.MeshBasicMaterial()))[0]
  return hit ? hit.point.z : 0
}

// ---------- жители комнат ----------
const SHAPES = {
  ingot: () => ({ geo: rbox(3.4, 2.3, 2.1, 0.66), y: 1.55, half: 1.7 }),
  block: () => ({ geo: rbox(3.1, 2.5, 2.1, 0.42), y: 1.62, half: 1.55 }),
  nugget: () => { const g = lumpGeo(3, 4, 0.55); g.scale(1.5, 1.05, 1.2); return { geo: g, y: 1.25, half: 1.5 } },
  coin: () => { const g = new THREE.CylinderGeometry(1.6, 1.6, 0.8, 56); g.rotateX(Math.PI / 2); return { geo: g, y: 1.95, half: 1.6 } },
  drop: () => { const g = new THREE.SphereGeometry(1.45, 44, 30); g.scale(1.22, 0.92, 1.05); return { geo: g, y: 1.3, half: 1.75, feet: false } },
}

export function buildMascot(kind, color, { mat } = {}) {
  const sh = SHAPES[kind]()
  const g = new THREE.Group()
  const m = mat || new THREE.MeshMatcapMaterial({ matcap: matcapTex(color) })
  const body = mesh(sh.geo, m, { ol: 0.1 })
  body.position.y = sh.y
  g.add(body)
  if (sh.feet !== false) {
    for (const x of [-0.85, 0.85]) {
      const f = mesh(new THREE.SphereGeometry(0.38, 20, 12), m, { ol: 0.08 })
      f.scale.set(1, 0.6, 1.3)
      f.position.set(x, 0.25, 0.25)
      g.add(f)
    }
  }
  for (const s of [-1, 1]) {
    const a = mesh(new THREE.CapsuleGeometry(0.22, 0.55, 6, 12), m, { ol: 0.07 })
    a.position.set(s * (sh.half + 0.2), -0.2, 0.1)
    a.rotation.z = s * 0.5
    body.add(a)
  }
  const eyes = []
  for (const sx of [-1, 1]) {
    const e = new THREE.Group()
    const white = mesh(new THREE.SphereGeometry(0.46, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffffff' }), { ol: 0.06 })
    white.scale.z = 0.45
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 12), new THREE.MeshBasicMaterial({ color: INK }))
    pupil.scale.z = 0.5
    pupil.position.set(-0.04 * sx, -0.02, 0.17)
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }))
    shine.position.set(-0.08, 0.09, 0.3)
    e.add(white, pupil, shine)
    e.position.set(0.62 * sx, 0.32, surfaceZ(sh.geo, 0.62 * sx, 0.32) + 0.02)
    body.add(e)
    eyes.push(e)
  }
  for (const sx of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.CircleGeometry(0.27, 20), new THREE.MeshBasicMaterial({ color: '#FF8FB1', transparent: true, opacity: 0.7 }))
    b.position.set(1.08 * sx, -0.28, surfaceZ(sh.geo, 1.08 * sx, -0.28) + 0.03)
    body.add(b)
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 20, Math.PI), new THREE.MeshBasicMaterial({ color: INK }))
  mouth.rotation.z = Math.PI
  mouth.position.set(0, -0.22, surfaceZ(sh.geo, 0, -0.22) + 0.03)
  body.add(mouth)
  return { group: g, body, mat: m, eyes, top: sh.y + 1.3 }
}

// житель дышит, моргает, подпрыгивает и поворачивается к стенду
export function mascotTick(m, st, t, dt) {
  const b = m.body
  b.scale.set(1 + Math.sin(t * 3) * 0.02, 1 - Math.sin(t * 3) * 0.03, 1)
  let jy = 0
  if (st.jump > 0) {
    st.jump = Math.max(0, st.jump - dt * 1.6)
    const k = 1 - st.jump
    jy = Math.sin(k * Math.PI) * 1.4
    b.rotation.y = k * Math.PI * 2
  }
  m.group.position.y = m.baseY + jy
  m.group.rotation.y += (st.yaw - m.group.rotation.y) * Math.min(1, dt * 4)
  st.blink -= dt
  const open = st.blink < 0.12 ? 0.12 : 1
  if (st.blink < 0) st.blink = 2.5 + Math.random() * 2.5
  for (const e of m.eyes) e.scale.y = open
}

// ---------- основа комнаты: витрина, панели, ковёр, вывеска, тумба с жителем ----------
export function baseRoom(cfg) {
  const box = buildBox(cfg)
  const R = box.room
  const add = (o, p) => { if (p) o.position.set(...p); R.add(o); return o }

  const panel = cfg.panel || '#9DB9EC', rail = cfg.rail || '#FFF3E0'
  add(mesh(rbox(16, 4.6, 0.4, 0.1), panel, { ol: 0 }), [0, Y0 + 2.3, -ROOM + 0.2])
  add(mesh(rbox(16.2, 0.42, 0.7, 0.15), rail, { ol: 0.06 }), [0, Y0 + 4.6, -ROOM + 0.32])
  for (const s of [-1, 1]) {
    add(mesh(rbox(0.4, 4.6, 16, 0.1), panel, { ol: 0 }), [s * (ROOM - 0.2), Y0 + 2.3, 0])
    add(mesh(rbox(0.7, 0.42, 16.2, 0.15), rail, { ol: 0.06 }), [s * (ROOM - 0.32), Y0 + 4.6, 0])
  }

  const PZ = cfg.pedZ ?? -1.8
  const rugCols = cfg.rug || ['#5A7BD8', '#FFF3E0', '#8FB0EE', '#FFF3E0', '#5A7BD8', '#FFD9A0', '#5A7BD8']
  const rug = new THREE.Mesh(new THREE.CircleGeometry(4.8, 64), new THREE.MeshToonMaterial({ gradientMap: GRAD, map: canvasTex(512, 512, (g, w) => {
    rugCols.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - i * 34, 0, 7); g.fill() })
  }) }))
  rug.rotation.x = -Math.PI / 2
  rug.scale.y = 0.72
  add(rug, [0, Y0 + 0.03, PZ + 0.4])

  add(wallSign(cfg.z, cfg.s, cfg.name, cfg.frame), [0, 4.7, -ROOM + 0.35])

  const ped = add(pedestal(2.1, 3.0, cfg.pedTop || cfg.frame), [0, Y0, PZ])
  const mascot = buildMascot(cfg.mascot, cfg.mascotColor, { mat: cfg.mascotMat })
  mascot.baseY = Y0 + ped.userData.top
  mascot.group.position.set(0, mascot.baseY, PZ)
  R.add(mascot.group)
  add(blob(1.9), [0, mascot.baseY + 0.02, PZ + 0.2])

  const st = { jump: 0, blink: 2, yaw: 0 }
  return {
    box, R, add, mascot,
    api: {
      ...box,
      mascotBody: mascot.body,
      head: V([0, mascot.baseY + mascot.top + 0.9, PZ]),
      lampPos: V([0, ROOM - 3, -0.6]),
      setActive() {},
      face(yaw) { st.yaw = yaw },
      jump() { if (st.jump <= 0) st.jump = 1 },
      tickMascot(t, dt) { mascotTick(mascot, st, t, dt) },
    },
  }
}

// ---------- мебель и приборы ----------
export function workTable(w = 5.6, d = 4.2, h = 3.4, col = '#D9965F', leg = '#B87444') {
  const g = new THREE.Group()
  const top = mesh(rbox(w, 0.4, d, 0.14), col, { ol: 0.07 })
  top.position.y = h
  g.add(top)
  for (const x of [-w / 2 + 0.4, w / 2 - 0.4]) for (const z of [-d / 2 + 0.4, d / 2 - 0.4]) {
    const l = mesh(rbox(0.35, h, 0.35, 0.08), leg, { ol: 0.05 })
    l.position.set(x, h / 2, z)
    g.add(l)
  }
  g.userData.top = h + 0.2
  return g
}

const glassMat = new THREE.MeshToonMaterial({ color: '#DDF3FF', gradientMap: GRAD, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })
export function jar(r = 0.6, h = 2) {
  const g = new THREE.Group()
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32, 1, true), glassMat)
  glass.position.y = h / 2
  glass.renderOrder = 3
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(r, 32), glassMat)
  bottom.rotation.x = -Math.PI / 2
  bottom.position.y = 0.02
  const rim = mesh(new THREE.TorusGeometry(r, 0.06, 8, 32), '#DDF3FF', { ol: 0.03 })
  rim.rotation.x = Math.PI / 2
  rim.position.y = h
  const base = mesh(new THREE.TorusGeometry(r, 0.05, 8, 32), '#DDF3FF', { ol: 0.03 })
  base.rotation.x = Math.PI / 2
  g.add(glass, bottom, rim, base)
  return g
}

// жидкость в банке: цилиндр нужного уровня
export function liquid(r, h, color, opacity = 0.65) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), new THREE.MeshToonMaterial({ color, gradientMap: GRAD, transparent: true, opacity }))
  m.position.y = h / 2 + 0.02
  m.renderOrder = 2
  return m
}

export function nail(scale = 1, mat = metal('#A9B3C2')) {
  const g = new THREE.Group()
  const head = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 24), mat, { ol: 0.03 })
  head.position.y = 2.0
  const shank = mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.8, 14), mat, { ol: 0.03 })
  shank.position.y = 1.05
  const tip = mesh(new THREE.ConeGeometry(0.14, 0.4, 14), mat, { ol: 0.03 })
  tip.rotation.x = Math.PI
  tip.position.y = 0.0
  g.add(head, shank, tip)
  g.scale.setScalar(scale)
  return g
}

export function anvil() {
  const g = new THREE.Group()
  const c = '#5B6172'
  const base = mesh(rbox(2.4, 0.6, 1.6, 0.12), c, { ol: 0.06 })
  base.position.y = 0.3
  const waist = mesh(rbox(1.1, 1.0, 0.9, 0.1), c, { ol: 0.06 })
  waist.position.y = 1.1
  const top = mesh(rbox(2.8, 0.6, 1.3, 0.14), '#6E7487', { ol: 0.06 })
  top.position.y = 1.9
  const horn = mesh(new THREE.ConeGeometry(0.42, 1.3, 20), '#6E7487', { ol: 0.06 })
  horn.rotation.z = Math.PI / 2
  horn.position.set(2.0, 1.95, 0)
  g.add(base, waist, top, horn)
  g.userData.top = 2.2
  return g
}

// молот на шарнире: замах и удар
export function hammer() {
  const pivot = new THREE.Group()
  const handle = mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.0, 12), '#B87444', { ol: 0.04 })
  handle.rotation.z = Math.PI / 2
  handle.position.x = -1.5
  const head = mesh(rbox(0.9, 0.9, 1.2, 0.12), '#5B6172', { ol: 0.06 })
  head.position.x = -3.0
  pivot.add(handle, head)
  pivot.rotation.z = -0.9
  return {
    group: pivot,
    async hit(onImpact) {
      await tween(0.35, (k) => { pivot.rotation.z = -0.9 - k * 0.5 })
      await tween(0.16, (k) => { pivot.rotation.z = -1.4 + k * 1.4 }, (k) => k * k)
      onImpact && onImpact()
      await tween(0.5, (k) => { pivot.rotation.z = -k * 0.9 })
    },
  }
}

export function crucible() {
  const g = new THREE.Group()
  const pts = [[0, 0], [0.9, 0], [1.1, 0.2], [1.25, 1.3], [1.12, 1.3], [0.98, 0.25], [0, 0.22]].map(([x, y]) => new THREE.Vector2(x, y))
  const pot = mesh(new THREE.LatheGeometry(pts, 36), '#7D6A63', { ol: 0.05 })
  const melt = new THREE.Mesh(new THREE.CircleGeometry(1.08, 36), new THREE.MeshBasicMaterial({ color: '#FF9A3D' }))
  melt.rotation.x = -Math.PI / 2
  melt.position.y = 1.05
  g.add(pot, melt)
  return { group: g, melt }
}

// горелка с язычком пламени
export function burner() {
  const g = new THREE.Group()
  const b = mesh(new THREE.CylinderGeometry(0.4, 0.55, 0.7, 20), '#5B6172', { ol: 0.04 })
  b.position.y = 0.35
  const f = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 16), new THREE.MeshBasicMaterial({ color: '#6FB8FF', transparent: true, opacity: 0.85 }))
  f.position.y = 1.15
  g.add(b, f)
  g.userData.flame = f
  return g
}

// облачко частиц: пар, искры, пузырьки
export function burst(parent, pos, color, { n = 10, spread = 0.9, rise = 2, size = 0.14, dur = 1.1 } = {}) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false })
  const geo = new THREE.SphereGeometry(size, 10, 8)
  const ps = []
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, mat)
    m.position.copy(pos)
    m.userData.v = new THREE.Vector3((Math.random() - 0.5) * spread, rise * (0.6 + Math.random() * 0.6), (Math.random() - 0.5) * spread)
    parent.add(m)
    ps.push(m)
  }
  return tween(dur, (k) => {
    mat.opacity = 1 - k
    for (const m of ps) { m.position.copy(pos).addScaledVector(m.userData.v, k); m.scale.setScalar(1 + k) }
  }, (k) => k).then(() => ps.forEach((m) => parent.remove(m)))
}

// предмет появляется с пружинкой
export function popIn(obj, dur = 0.6) {
  obj.visible = true
  return tween(dur, (k) => obj.scale.setScalar(Math.max(0.001, outBack(k))), (k) => k)
}
export function popOut(obj, dur = 0.3) {
  return tween(dur, (k) => obj.scale.setScalar(Math.max(0.001, 1 - k))).then(() => { obj.visible = false })
}

export { toon, metal, mesh, rbox, plate, INK, GRAD, tween, lerp, clamp, canvasTex } from './toon.js'
export { pedestal, blob, ROOM } from './box.js'
