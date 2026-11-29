import '@fontsource-variable/nunito'
import './style.css'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { ELEMENTS, FAMILIES, TRUE_COLOR } from './elements.js'
import { INK, toon, metal, mesh, rbox, canvasTex, tween, stepTweens, lerp, clamp, smooth, wait } from './toon.js'
import { OUTER, ROOM } from './box.js'
import { buildAgBox } from './room-ag.js'
import { buildAuBox } from './room-au.js'
import { buildCuBox } from './room-cu.js'
import { buildFeBox } from './room-fe.js'
import { buildHgBox } from './room-hg.js'

// шрифт нужен до того, как рисуем надписи на кубиках
await Promise.all([
  document.fonts.load("1000 80px 'Nunito Variable'", 'AgСеребро0123'),
  document.fonts.load("800 40px 'Nunito Variable'", 'Аа'),
]).catch(() => {})

const $ = (s) => document.querySelector(s)
const canvas = $('#c')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
// на телефонах чуть меньше пикселей и тень попроще: так быстрее
const COARSE = matchMedia('(pointer: coarse)').matches
renderer.setPixelRatio(Math.min(devicePixelRatio, COARSE ? 1.5 : 2))
renderer.setClearColor(0, 0)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200)
scene.add(new THREE.HemisphereLight('#ffffff', '#ffd6c4', 1.55))
const sun = new THREE.DirectionalLight('#fff4e4', 1.9)
sun.position.set(-7, 11, 16)
sun.castShadow = true
sun.shadow.mapSize.set(COARSE ? 1024 : 2048, COARSE ? 1024 : 2048)
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, near: 1, far: 60 })
sun.shadow.bias = -0.0005
sun.shadow.normalBias = 0.02
scene.add(sun)

// ---------- таблица фасадом к нам ----------
const STEP = 1.08, CUBE = 0.92
const rowY = (row) => (row <= 7 ? (4 - row) * STEP : -3 * STEP - 0.5 - (row - 8) * STEP)
const YC = -1.33
const table = new THREE.Group()
scene.add(table)

const wall = new THREE.Mesh(new THREE.PlaneGeometry(80, 50), new THREE.ShadowMaterial({ color: '#1E5C8A', opacity: 0.22 }))
wall.position.z = -0.02
wall.receiveShadow = true
table.add(wall)

function faceTex(e, dark) {
  return canvasTex(128, 128, (g, w) => {
    g.fillStyle = dark ? INK : '#ffffff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `1000 ${e.s.length > 1 ? 54 : 62}px 'Nunito Variable'`
    g.fillText(e.s, w / 2, 70)
    g.font = "900 21px 'Nunito Variable'"
    g.textAlign = 'left'
    g.globalAlpha = 0.75
    g.fillText(String(e.z), 13, 20)
  })
}

// металлы-комнаты: у каждой свои стенды, вкладки и житель
const HEROES = { Ag: buildAgBox(), Au: buildAuBox(), Cu: buildCuBox(), Fe: buildFeBox(), Hg: buildHgBox() }
let cur = null, curCell = null // комната, в которой мы сейчас

// одна лампа на все комнаты: переезжает туда, куда заходим
const lamp = new THREE.PointLight('#FFE7C2', 0, 0, 0)
scene.add(lamp)

const cells = []
const targets = []
const faceGeo = new THREE.PlaneGeometry(0.84, 0.84)
const geos = new Map()
const cubeGeo = (d) => { if (!geos.has(d)) geos.set(d, rbox(CUBE, CUBE, d, 0.13)); return geos.get(d) }
for (const e of ELEMENTS) {
  const g = new THREE.Group()
  g.position.set((e.col - 9.5) * STEP, rowY(e.row) - YC, 0)
  table.add(g)
  const cell = { e, g, z: 0, s: 1, kick: 0, hero: HEROES[e.s] || null }
  if (cell.hero) {
    const b = cell.hero.group
    b.scale.setScalar(CUBE / OUTER)
    b.position.z = CUBE / 2
    g.add(b)
    cell.hero.proxy.userData.cell = cell
    targets.push(cell.hero.proxy)
  } else {
    const d = e.metal ? CUBE : 0.5
    const col = e.metal ? TRUE_COLOR[e.s] || FAMILIES[e.fam].color : FAMILIES[e.fam].color
    const m = mesh(cubeGeo(d), e.metal ? metal(col) : toon(col), { ol: 0.03, cast: true })
    m.position.z = d / 2
    m.userData.cell = cell
    g.add(m)
    targets.push(m)
    const f = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ map: faceTex(e, e.fam !== 'edge'), transparent: true, depthWrite: false }))
    f.position.z = d + 0.004
    f.raycast = () => {}
    g.add(f)
  }
  cells.push(cell)
}
const heroCells = cells.filter((c) => c.hero)

// ---------- интерфейс ----------
const ui = {
  intro: $('#intro'), tip: $('#tip'), panel: $('#panel'), ptabs: $('#ptabs'), pbody: $('#pbody'),
  exit: $('#exit'), bubble: $('#bubble'), badges: $('#badges'),
}
const legend = $('#legend')
legend.innerHTML = Object.entries(FAMILIES).map(([k, f]) => `<span><i style="--c:${f.color}"></i>${f.name}</span>`).join('')
for (const c of heroCells) {
  const b = document.createElement('button')
  b.className = 'badge'
  b.innerHTML = '<i>→</i>'
  b.setAttribute('aria-label', 'Зайти в комнату: ' + c.e.name)
  b.onclick = () => openHero(c)
  ui.badges.appendChild(b)
  c.badge = b
}

// ---------- камера ----------
const controls = new OrbitControls(camera, canvas)
controls.enabled = false
controls.enablePan = false
controls.enableDamping = true
controls.dampingFactor = 0.08
controls.rotateSpeed = 0.5
controls.zoomSpeed = 0.6

const look = new THREE.Vector3()
const HOME = { pos: new THREE.Vector3(), tgt: new THREE.Vector3(0, -0.1, 0) }
let W = 1, H = 1
let mode = 'table' // table | busy | inside
let vo = 0 // сдвиг кадра, когда открыта панель
let panelW = 400

let portrait = false
let panX = 0.6, panMax = 0, unitsPerPx = 0 // телефон стоя: таблицу листают пальцем
const fovRoom = () => (portrait ? 80 : 58)
const fovStand = () => (portrait ? 72 : 44)

function fit() {
  W = innerWidth; H = innerHeight
  renderer.setSize(W, H, false)
  camera.aspect = W / H
  const tw = 21, th = 12.8
  const t = Math.tan(THREE.MathUtils.degToRad(15))
  const was = portrait
  portrait = W / H < 0.9
  document.body.classList.toggle('portrait', portrait)
  if (portrait && !was) ui.intro.style.cssText = ''
  if (portrait) {
    // таблица во всю высоту под заголовком, остальное — свайпом вбок
    const top = Math.min(190, H * 0.24), bottom = 64
    const visH = (th * H) / (H - top - bottom)
    const shift = ((top - bottom) / 2 / H) * visH
    const visW = visH * camera.aspect
    panMax = Math.max(0, (tw - 1) / 2 - visW / 2)
    unitsPerPx = visW / W
    panX = clamp(panX, -panMax, panMax)
    HOME.pos.set(panX, 1.2 + shift, visH / 2 / t)
    HOME.tgt.set(panX, -0.1 + shift, 0)
  } else {
    // на низком экране (телефон лёжа) сверху место под подпись автора
    const top = H < 520 ? 34 : 0
    const visH = Math.max((th * H) / (H - top), tw / camera.aspect)
    const shift = (top / 2 / H) * visH
    panMax = 0
    HOME.pos.set(0, 1.2 + shift, visH / 2 / t)
    HOME.tgt.set(0, -0.1 + shift, 0)
  }
  if (mode === 'table') { camera.position.copy(HOME.pos); look.copy(HOME.tgt) }
  camera.updateProjectionMatrix()
}
fit()
addEventListener('resize', fit)

// ---------- указатель ----------
const pointer = new THREE.Vector2(9, 9)
const ndc = new THREE.Vector2()
const ray = new THREE.Raycaster()
let hovered = null
let down = null
let drag = null
let touch = COARSE // у пальца нет наведения: подсказку показываем по тапу
let tapTip = null
canvas.addEventListener('pointermove', (ev) => {
  touch = ev.pointerType === 'touch'
  pointer.set(ev.clientX, ev.clientY)
  ndc.set((ev.clientX / W) * 2 - 1, -(ev.clientY / H) * 2 + 1)
  if (drag) {
    const dx = ev.clientX - drag.x
    if (Math.abs(dx) > 6) drag.moved = true
    if (drag.moved) { panX = clamp(drag.pan - dx * unitsPerPx, -panMax, panMax); HOME.pos.x = HOME.tgt.x = panX; tapTip = null }
  }
})
canvas.addEventListener('pointerleave', () => { pointer.set(9, 9); ndc.set(9, 9) })
canvas.addEventListener('pointerdown', (ev) => {
  touch = ev.pointerType === 'touch'
  down = [ev.clientX, ev.clientY]
  if (portrait && mode === 'table') drag = { x: ev.clientX, pan: panX, moved: false }
})
canvas.addEventListener('pointercancel', () => { drag = null; down = null })
canvas.addEventListener('pointerup', (ev) => {
  drag = null
  if (!down || Math.hypot(ev.clientX - down[0], ev.clientY - down[1]) > 6) return
  down = null
  ndc.set((ev.clientX / W) * 2 - 1, -(ev.clientY / H) * 2 + 1)
  if (mode === 'table') {
    const c = pick()
    if (c && c.hero) openHero(c)
    else if (c) { c.kick = 1; tapTip = { cell: c, x: ev.clientX, y: ev.clientY, until: time + 2 } }
  } else if (mode === 'inside') {
    ray.setFromCamera(ndc, camera)
    if (ray.intersectObject(cur.mascotBody, true).length) { cur.jump(); say(cur.phrases[(phraseI++) % cur.phrases.length]) }
  }
})
addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && mode === 'inside') leave() })

function pick() {
  ray.setFromCamera(ndc, camera)
  const hit = ray.intersectObjects(targets, false)[0]
  return hit ? hit.object.userData.cell : null
}

// ---------- кубик выезжает из таблицы ----------
const ID = new THREE.Quaternion()
const PULL = { pos: new THREE.Vector3(0, -0.2, 9.4), s: 3.4 / OUTER }
const atPull = (a) => new THREE.Vector3(...a).multiplyScalar(PULL.s).add(PULL.pos)

// одно плавное движение: таблица выпрямляется, кубик летит к нам по дуге
async function pullOut(cell, dur = 1.25) {
  const b = cell.hero.group
  cell.out = true
  table.updateMatrixWorld(true)
  scene.attach(b)
  // ячейка сразу встаёт в покой — потом кубик вернётся ровно на своё место
  cell.z = 0.12; cell.s = 1; cell.kick = 0
  cell.g.position.z = cell.z
  cell.g.scale.setScalar(1)
  const r0 = table.rotation.clone()
  const P0 = b.position.clone(), Q0 = b.quaternion.clone(), S0 = b.scale.x
  await tween(dur, (k) => {
    table.rotation.set(r0.x * (1 - k), r0.y * (1 - k), 0)
    b.position.lerpVectors(P0, PULL.pos, k)
    b.position.y += Math.sin(k * Math.PI) * 0.9
    b.quaternion.slerpQuaternions(Q0, ID, k)
    b.rotateY(Math.sin(k * Math.PI) * 0.3)
    b.scale.setScalar(lerp(S0, PULL.s, k))
  }, smooth)
}

async function putBack(cell, dur = 1.0) {
  const b = cell.hero.group
  const P0 = b.position.clone(), Q0 = b.quaternion.clone(), S0 = b.scale.x
  cell.g.updateMatrixWorld(true)
  const P1 = cell.g.localToWorld(new THREE.Vector3(0, 0, CUBE / 2))
  const Q1 = cell.g.getWorldQuaternion(new THREE.Quaternion())
  const S1 = (CUBE / OUTER) * cell.s
  await tween(dur, (k) => {
    b.position.lerpVectors(P0, P1, k)
    b.position.y += Math.sin(k * Math.PI) * 0.6
    b.quaternion.slerpQuaternions(Q0, Q1, k)
    b.rotateY(-Math.sin(k * Math.PI) * 0.25)
    b.scale.setScalar(lerp(S0, S1, k))
  }, smooth)
  cell.g.attach(b)
  b.position.set(0, 0, CUBE / 2)
  b.quaternion.identity()
  b.scale.setScalar(CUBE / OUTER)
  cell.out = false
}

function openHero(cell) {
  if (mode !== 'table') return
  enter(cell)
}

// ---------- внутрь комнаты ----------
const toWorld = (a) => cur.group.localToWorld(new THREE.Vector3(...a))
const phase = (k, a, b) => smooth(clamp((k - a) / (b - a), 0, 1))

async function enter(cell) {
  mode = 'busy'
  cur = cell.hero
  curCell = cell
  document.body.classList.add('away')
  cur.setActive(true)
  cur.room.add(lamp)
  lamp.position.copy(cur.lampPos)
  lamp.intensity = 1.1
  buildTabs()
  const pulled = pullOut(cell)
  // камера трогается, пока кубик ещё летит: без остановки между шагами
  await wait(0.65)
  const st = cur.stations.passport
  const c0 = camera.position.clone(), t0 = look.clone()
  const c1 = atPull(st.cam), t1 = atPull(st.tgt)
  camera.near = 0.01
  let shown = false
  await tween(2.4, (k) => {
    camera.position.lerpVectors(c0, c1, k)
    look.lerpVectors(t0, t1, k)
    camera.fov = lerp(30, fovRoom(), phase(k, 0.3, 1))
    vo = phase(k, 0.6, 1)
    if (!shown && k > 0.86) { shown = true; document.body.classList.add('inside'); showPanel() }
  }, smooth)
  await pulled
  mode = 'inside'
  freeLook()
}

async function leave() {
  if (mode !== 'inside') return
  mode = 'busy'
  controls.enabled = false
  stationId++
  hidePanel()
  const c0 = camera.position.clone(), t0 = look.clone(), v0 = vo, f0 = camera.fov
  const back = tween(2.2, (k) => {
    camera.position.lerpVectors(c0, HOME.pos, k)
    look.lerpVectors(t0, HOME.tgt, k)
    camera.fov = lerp(f0, 30, phase(k, 0, 0.75))
    vo = v0 * (1 - phase(k, 0, 0.5))
  }, smooth)
  // кубик начинает возвращаться, когда камера уже вылетела наружу
  await wait(1.0)
  camera.near = 0.1
  document.body.classList.remove('inside')
  await putBack(curCell, 1.15)
  await back
  cur.setActive(false)
  lamp.intensity = 0
  cur = curCell = null
  document.body.classList.remove('away')
  mode = 'table'
}

let stationId = 0
async function goStation(id) {
  const my = ++stationId
  controls.enabled = false
  const st = cur.stations[id]
  const c0 = camera.position.clone(), t0 = look.clone(), f0 = camera.fov
  // на узком экране отходим от стенда чуть назад, но не выходим из комнаты
  let cam = st.cam
  if (portrait && st.pcam) cam = st.pcam
  else if (portrait && id !== 'passport') cam = cam.map((v, i) => clamp(st.tgt[i] + (v - st.tgt[i]) * 1.25, -ROOM + 0.4, ROOM - 0.4))
  const c1 = toWorld(cam), t1 = toWorld(st.tgt)
  // общий вид комнаты — широким углом, стенды — как через объектив, крупнее
  const f1 = st.fov || (id === 'passport' ? fovRoom() : fovStand())
  await tween(1.5, (k) => {
    if (my !== stationId) return
    camera.position.lerpVectors(c0, c1, k)
    look.lerpVectors(t0, t1, k)
    camera.fov = lerp(f0, f1, k)
  }, smooth)
  if (my === stationId && mode === 'inside') freeLook()
}

// внутри можно чуть повернуть голову мышкой
function freeLook() {
  controls.target.copy(look)
  const off = camera.position.clone().sub(look)
  const sph = new THREE.Spherical().setFromVector3(off)
  controls.minAzimuthAngle = sph.theta - 0.45
  controls.maxAzimuthAngle = sph.theta + 0.45
  controls.minPolarAngle = Math.max(0.2, sph.phi - 0.3)
  controls.maxPolarAngle = Math.min(Math.PI - 0.2, sph.phi + 0.25)
  controls.minDistance = sph.radius * 0.55
  controls.maxDistance = sph.radius * 1.04
  controls.enabled = true
}

// ---------- панель комнаты ----------
let phraseI = 0
let sayTimer = 0
function say(text) {
  ui.bubble.textContent = text
  ui.bubble.classList.remove('pop')
  void ui.bubble.offsetWidth
  ui.bubble.classList.add('pop')
  sayTimer = 6
}
function renderTab(i, fly = true) {
  const t = cur.tabs[i]
  ui.ptabs.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === i))
  ui.pbody.innerHTML = t.html()
  ui.pbody.scrollTop = 0
  if (t.mount) t.mount(ui.pbody, cur, say)
  cur.face(t.face || 0)
  say(t.say)
  if (fly) goStation(t.station)
}
function buildTabs() {
  ui.ptabs.innerHTML = cur.tabs.map((t, i) => `<button data-i="${i}">${t.tab}</button>`).join('')
  ui.ptabs.querySelectorAll('button').forEach((b) => (b.onclick = () => { if (mode === 'inside') renderTab(+b.dataset.i) }))
}
ui.exit.onclick = leave
function showPanel() {
  ui.panel.hidden = false
  ui.exit.hidden = false
  renderTab(0, false)
}
function hidePanel() {
  ui.panel.hidden = true
  ui.exit.hidden = true
  sayTimer = 0
}

// ---------- кадр ----------
const tmp = new THREE.Vector3()
const timer = new THREE.Timer()
let time = 0
function project(v) {
  tmp.copy(v).project(camera)
  return [(tmp.x * 0.5 + 0.5) * W, (-tmp.y * 0.5 + 0.5) * H, tmp.z]
}
// угол «дыры» в таблице над переходными металлами: там заголовок
const GAP = [new THREE.Vector3((3 - 9.5) * STEP - 0.46, rowY(1) + 0.46 - YC, 0), new THREE.Vector3((12 - 9.5) * STEP + 0.46, rowY(3) - 0.46 - YC, 0)]

function frame() {
  timer.update()
  const dt = Math.min(timer.getDelta(), 0.05)
  time += dt
  stepTweens(dt)

  // наклон таблицы за мышкой
  if (mode === 'table') {
    const px = pointer.x < 9 ? (pointer.x / W) * 2 - 1 : 0, py = pointer.y < 9 ? (pointer.y / H) * 2 - 1 : 0
    table.rotation.y += (px * 0.07 - table.rotation.y) * Math.min(1, dt * 3)
    table.rotation.x += (py * 0.045 - table.rotation.x) * Math.min(1, dt * 3)
    hovered = touch || drag?.moved ? null : pick()
  } else hovered = null
  canvas.style.cursor = hovered ? 'pointer' : mode === 'inside' ? 'grab' : 'default'

  for (const c of cells) {
    if (c.out) continue
    const on = hovered === c
    const zt = on ? (c.hero ? 2.4 : 0.45) : c.hero ? 0.12 : 0
    const st = on && c.hero ? 2.5 : 1
    c.z += (zt - c.z) * Math.min(1, dt * 6.5)
    c.s += (st - c.s) * Math.min(1, dt * 6)
    if (c.kick > 0) c.kick = Math.max(0, c.kick - dt * 2.5)
    c.g.position.z = c.z + Math.sin(c.kick * Math.PI) * 0.6
    c.g.scale.setScalar(c.s)
  }
  for (const h of Object.values(HEROES)) h.update(time, dt)

  // камера
  if (mode === 'table') { camera.position.lerp(HOME.pos, Math.min(1, dt * 6)); look.lerp(HOME.tgt, Math.min(1, dt * 6)) }
  if (controls.enabled) { controls.update(); look.copy(controls.target) } else camera.lookAt(look)
  // панель слева (или снизу на телефоне) — сдвигаем кадр, чтобы стенд был в свободной части
  if (vo > 0.001) {
    if (portrait) camera.setViewOffset(W, H, 0, vo * H * 0.25, W, H)
    else { panelW = ui.panel.offsetWidth || panelW; camera.setViewOffset(W, H, -vo * Math.min(W * 0.3, (18 + panelW) / 2), 0, W, H) }
  } else camera.clearViewOffset()
  camera.updateProjectionMatrix()

  // изнутри комнаты таблицу и другие комнаты не рисуем, стекло убираем
  let inBox = false
  if (cur) {
    tmp.copy(camera.position)
    cur.group.worldToLocal(tmp)
    inBox = Math.abs(tmp.x) < ROOM + 1 && Math.abs(tmp.y) < ROOM + 1 && tmp.z < ROOM + 0.4 && tmp.z > -ROOM - 1
    cur.glass.visible = !inBox
  }
  table.visible = !inBox
  for (const h of Object.values(HEROES)) if (h !== cur) h.group.visible = !inBox

  // заголовок в «дыре» таблицы
  if (!portrait && (mode === 'table' || mode === 'busy')) {
    table.updateMatrixWorld()
    const a = project(table.localToWorld(GAP[0].clone())), b = project(table.localToWorld(GAP[1].clone()))
    const iw = b[0] - a[0], ih = b[1] - a[1]
    // на маленьком экране оставляем только крупный заголовок
    let fs = Math.min(iw / 13, ih / 4.4)
    const tiny = fs < 20
    if (tiny) fs = Math.min(iw / 12, ih / 1.5)
    ui.intro.classList.toggle('tiny', tiny)
    ui.intro.style.transform = `translate(${a[0]}px, ${a[1]}px)`
    ui.intro.style.width = iw + 'px'
    ui.intro.style.height = ih + 'px'
    ui.intro.style.fontSize = fs + 'px'
  }
  // кнопки-стрелки над комнатами
  for (const c of heroCells) {
    if (c.out) { c.badge.style.opacity = 0; continue }
    c.g.updateMatrixWorld()
    const [x, y] = project(c.g.localToWorld(tmp.set(0.42, 0.42, CUBE)))
    c.badge.style.transform = `translate(${x}px, ${y}px)`
    c.badge.style.opacity = ''
  }
  // подсказка у курсора
  if (tapTip && (time > tapTip.until || mode !== 'table')) tapTip = null
  const tc = hovered || tapTip?.cell
  if (tc) {
    const e = tc.e
    const html = `<b>${e.z}</b>${e.name}${tc.hero ? '<em>заходи внутрь →</em>' : `<small>${FAMILIES[e.fam].name}</small>`}`
    if (ui.tip.innerHTML !== html) ui.tip.innerHTML = html
    ui.tip.hidden = false
    const px = hovered ? pointer.x : tapTip.x, py = hovered ? pointer.y : tapTip.y
    const x = Math.min(px + 16, W - ui.tip.offsetWidth - 8), y = hovered ? py + 18 : py - 56
    ui.tip.style.transform = `translate(${Math.max(8, x)}px, ${Math.max(8, y)}px)`
  } else ui.tip.hidden = true
  // реплика жителя
  if (mode === 'inside' && sayTimer > 0) {
    sayTimer -= dt
    const [x, y, z] = project(toWorld(cur.head.toArray()))
    const vis = z < 1 && x > 0 && x < W && y > 0 && y < H
    ui.bubble.hidden = !vis || sayTimer <= 0
    ui.bubble.style.transform = `translate(${x}px, ${y}px)`
  } else ui.bubble.hidden = true

  renderer.render(scene, camera)
  requestAnimationFrame(frame)
}
// шейдеры зеркала собираем заранее, чтобы влёт не споткнулся на первом кадре
HEROES.Ag.setActive(true)
renderer.compile(scene, camera)
HEROES.Ag.setActive(false)
document.body.classList.add('ready')
frame()

// ссылка вида #ag или #fe-rust сразу открывает комнату и вкладку
const deep = location.hash.match(/^#([a-z]{1,2})(?:-(\w+))?$/)
const deepCell = deep && heroCells.find((c) => c.e.s.toLowerCase() === deep[1])
if (deepCell) {
  setTimeout(async () => {
    await enter(deepCell)
    const tab = cur.tabs.findIndex((t) => t.id === deep[2])
    if (tab > 0) renderTab(tab)
  }, 500)
}
if (import.meta.env.DEV) window.__m = { renderer, scene, camera }
