import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { INK, GRAD, toon, metal, matcapTex, mesh, rbox, canvasTex, plate, tween, lerp, rng } from './toon.js'
import { ROOM } from './box.js'
import { Y0, V, textTex, glowTex, baseRoom } from './room-kit.js'
import { AG_TABS } from './ag-tabs.js'

const SILVER = '#DCE4EE'

// точки, откуда камера смотрит на каждый стенд (координаты комнаты)
export const AG_STATIONS = {
  passport: { cam: [0, 2.6, 7.5], tgt: [0.6, -1.6, -4] },
  atom: { cam: [1.6, 1.6, 7.4], tgt: [-4.2, 0.1, -0.5] },
  mirror: { cam: [-3.4, 1.4, 6.9], tgt: [3.8, -1.7, -1.2] },
  current: { cam: [-1.2, 2.8, 7.6], tgt: [4.6, -4.4, 3.6] },
}

const LIT = new THREE.Color('#FFE066')
// ---------- атом серебра: 2, 8, 18, 18, 1 ----------
function buildAtom() {
  const g = new THREE.Group()
  const nuc = mesh(new THREE.SphereGeometry(0.6, 32, 20), '#FF7A9C', { ol: 0.06 })
  g.add(nuc)
  const nl = plate(1.3, 0.62, textTex(260, 124, (c, w, h) => { c.fillStyle = '#ffffff'; c.font = "1000 84px 'Nunito Variable'"; c.fillText('47+', w / 2, h / 2 + 4) }))
  nl.position.z = 0.62
  g.add(nl)
  const radii = [1.0, 1.42, 1.86, 2.3, 3.0]
  const counts = [2, 8, 18, 18, 1]
  const shells = radii.map((r, i) => {
    const sg = new THREE.Group()
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, i === 4 ? 0.05 : 0.035, 8, 120), new THREE.MeshBasicMaterial({ color: i === 4 ? '#FF6B3D' : INK, transparent: true, opacity: i === 4 ? 0.95 : 0.5 }))
    sg.add(ring)
    const els = []
    for (let k = 0; k < counts[i]; k++) {
      const outer = i === 4
      const e = mesh(new THREE.SphereGeometry(outer ? 0.24 : 0.11, 16, 10), outer ? new THREE.MeshToonMaterial({ color: '#FFD43B', gradientMap: GRAD }) : toon('#5CC8FF'), { ol: outer ? 0.05 : 0.03 })
      const a = (k / counts[i]) * Math.PI * 2 + i
      e.position.set(Math.cos(a) * r, Math.sin(a) * r, 0)
      sg.add(e)
      els.push(e)
    }
    g.add(sg)
    return { g: sg, ring, els, r, speed: (0.9 / (i + 1)) * (i % 2 ? -1 : 1) }
  })
  // подпись 5s¹ у внешнего электрона
  const tag = plate(1.5, 0.6, textTex(300, 120, (c, w, h) => {
    c.fillStyle = '#FFF8EE'; c.strokeStyle = INK; c.lineWidth = 8
    c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 30); c.fill(); c.stroke()
    c.fillStyle = INK; c.font = "1000 70px 'Nunito Variable'"; c.fillText('5s¹', w / 2, h / 2 + 4)
  }))
  tag.position.set(0, 0.55, 0.1)
  shells[4].els[0].add(tag)
  return { group: g, nuc, shells, tag }
}

// ---------- кубок, подсвечник ----------
function lathe(points, mat, ol = 0.05) {
  return mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 40), mat, { ol })
}

export function buildAgBox() {
  const base = baseRoom({
    z: 47, s: 'Ag', name: 'Серебро', frame: '#C9D6E6', pedTop: SILVER,
    wall: '#D9E6FF', wall2: '#CDDCFB', floorA: '#FFF3E0', floorB: '#BCD3F7', ceil: '#EEF3FF',
    mascot: 'ingot', mascotColor: SILVER,
  })
  const { R, add, mascot } = base
  const silver = metal(SILVER)
  const stamp = plate(2.3, 0.86, textTex(460, 172, (c, w, h) => {
    c.font = "1000 110px 'Nunito Variable'"
    c.globalAlpha = 0.55
    c.fillText('Ag 999', w / 2, h / 2 + 6)
  }))
  stamp.rotation.x = -Math.PI / 2
  stamp.position.y = 1.17
  mascot.body.add(stamp)

  // полки на задней стене
  const shelf = (x, y) => {
    add(mesh(rbox(4.8, 0.36, 1.7, 0.1), '#D9965F', { ol: 0.07 }), [x, y, -ROOM + 0.85])
    for (const dx of [-1.8, 1.8]) add(mesh(rbox(0.3, 0.8, 0.9, 0.08), '#B87444', { ol: 0.05 }), [x + dx, y - 0.56, -ROOM + 0.5])
    return y + 0.18
  }
  const LS1 = shelf(-5.0, -2.2), LS2 = shelf(-5.0, 1.0), RS1 = shelf(5.0, -2.2), RS2 = shelf(5.0, 1.0)
  const SZ = -ROOM + 0.95

  // монеты стопками
  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 28)
  const rnd = rng(7)
  ;[[-6.5, 4], [-5.4, 6], [-4.3, 3]].forEach(([x, n]) => {
    for (let i = 0; i < n; i++) add(mesh(coinGeo, silver, { ol: 0.03 }), [x + (rnd() - 0.5) * 0.12, LS1 + 0.07 + i * 0.15, SZ + (rnd() - 0.5) * 0.12])
  })
  const standing = add(mesh(coinGeo, silver, { ol: 0.03 }), [-3.4, LS1 + 0.42, SZ])
  standing.rotation.set(Math.PI / 2, 0, 0.2)

  // кубок
  const cup = lathe([[0, 0], [0.72, 0], [0.72, 0.16], [0.3, 0.3], [0.15, 0.55], [0.15, 0.95], [0.45, 1.1], [0.92, 1.5], [1.02, 2.2], [0.88, 2.2], [0.78, 1.62], [0.3, 1.28], [0, 1.28]], silver, 0.05)
  add(cup, [-5.0, LS2, SZ])
  for (const s of [-1, 1]) {
    const hnd = mesh(new THREE.TorusGeometry(0.36, 0.08, 8, 20, Math.PI), silver, { ol: 0.03 })
    hnd.rotation.z = -s * Math.PI / 2
    hnd.position.set(-5.0 + s * 1.02, LS2 + 1.72, SZ)
    R.add(hnd)
  }

  // подсвечник со свечой
  const stick = lathe([[0, 0], [0.62, 0], [0.62, 0.14], [0.22, 0.3], [0.12, 0.5], [0.12, 1.3], [0.36, 1.42], [0.4, 1.6], [0, 1.6]], silver, 0.05)
  add(stick, [3.7, RS1, SZ])
  add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.9, 16), '#FFF3E0', { ol: 0.04 }), [3.7, RS1 + 2.05, SZ])
  const flame = add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), new THREE.MeshBasicMaterial({ color: '#FFD43B' })), [3.7, RS1 + 2.65, SZ])
  flame.scale.y = 1.6

  // кольцо на подушечке
  add(mesh(rbox(1.4, 0.5, 1.3, 0.22), '#FF7A9C', { ol: 0.05 }), [5.8, RS1 + 0.25, SZ])
  const ring = add(mesh(new THREE.TorusGeometry(0.42, 0.11, 12, 36), silver, { ol: 0.035 }), [5.8, RS1 + 0.98, SZ])
  add(mesh(new THREE.OctahedronGeometry(0.2), toon('#7FE3FF'), { ol: 0.03 }), [5.8, RS1 + 1.5, SZ])

  // модель решётки ГЦК
  const fcc = new THREE.Group()
  const fb = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.6, 1.6, 1.6)), new THREE.LineBasicMaterial({ color: INK }))
  fcc.add(fb)
  const pts = []
  for (const x of [-0.8, 0.8]) for (const y of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) pts.push([x, y, z])
  pts.push([0, 0, 0.8], [0, 0, -0.8], [0, 0.8, 0], [0, -0.8, 0], [0.8, 0, 0], [-0.8, 0, 0])
  const ballGeo = new THREE.SphereGeometry(0.22, 18, 12)
  pts.forEach((p) => { const b = mesh(ballGeo, silver, { ol: 0.03 }); b.position.set(...p); fcc.add(b) })
  add(fcc, [5.0, RS2 + 1.35, SZ])
  const fccTag = add(plate(1.6, 0.6, textTex(320, 120, (c, w, h) => {
    c.fillStyle = '#FFF8EE'; c.strokeStyle = INK; c.lineWidth = 8
    c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.fill(); c.stroke()
    c.fillStyle = INK; c.font = "1000 64px 'Nunito Variable'"; c.fillText('ГЦК', w / 2, h / 2 + 4)
  })), [3.5, RS2 + 0.32, SZ + 0.55])
  fccTag.rotation.x = -0.5

  // медаль на стене: «золото» почти целиком из серебра
  const medal = new THREE.Group()
  for (const [x, rz, col] of [[-0.32, 0.38, '#4F7CFF'], [0.32, -0.38, '#FF6B8B']]) {
    const rib = mesh(rbox(0.62, 2.4, 0.1, 0.04), col, { ol: 0.04 })
    rib.position.set(x, 1.15, 0)
    rib.rotation.z = rz
    medal.add(rib)
  }
  const disc = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.18, 40), metal('#FFC83D'), { ol: 0.05 })
  disc.rotation.x = Math.PI / 2
  medal.add(disc)
  const one = plate(0.9, 0.9, textTex(180, 180, (c, w, h) => { c.font = "1000 130px 'Nunito Variable'"; c.globalAlpha = 0.6; c.fillText('1', w / 2, h / 2 + 8) }))
  one.position.z = 0.1
  medal.add(one)
  add(medal, [-6.0, 5.0, -ROOM + 0.3])

  // картина: Аргентина — «серебряная страна»
  const pic = new THREE.Group()
  pic.add(mesh(rbox(3.8, 2.9, 0.3, 0.12), metal('#E9D7A6'), { ol: 0.06 }))
  const flag = plate(3.3, 2.4, canvasTex(330, 240, (g, w, h) => {
    g.fillStyle = '#75AADB'; g.fillRect(0, 0, w, h)
    g.fillStyle = '#ffffff'; g.fillRect(0, h / 3, w, h / 3)
    g.fillStyle = '#F6B40E'; g.beginPath(); g.arc(w / 2, h / 2, 22, 0, 7); g.fill()
    g.strokeStyle = '#F6B40E'; g.lineWidth = 5
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 26, h / 2 + Math.sin(a) * 26); g.lineTo(w / 2 + Math.cos(a) * 36, h / 2 + Math.sin(a) * 36); g.stroke() }
  }))
  flag.position.z = 0.17
  pic.add(flag)
  add(pic, [6.0, 5.0, -ROOM + 0.3])

  // ---------- атом на голопроекторе ----------
  const AX = -4.4, AY = 0.2, AZ = -0.5
  add(mesh(new THREE.CylinderGeometry(0.55, 0.8, 4.4, 28), '#8FB0EE', { ol: 0.07 }), [AX, Y0 + 2.2, AZ])
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 28), new THREE.MeshBasicMaterial({ color: '#BDF3FF' })), [AX, Y0 + 4.45, AZ])
  const beam = add(new THREE.Mesh(new THREE.CylinderGeometry(2.4, 0.7, 3.3, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#BDF3FF', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })), [AX, Y0 + 6.1, AZ])
  beam.raycast = () => {}
  const atom = buildAtom()
  atom.group.position.set(AX, AY, AZ)
  R.add(atom.group)
  R.updateMatrixWorld(true)
  atom.group.lookAt(V(AG_STATIONS.atom.cam))

  // ---------- зеркало на правой стене ----------
  const mirrorGroup = new THREE.Group()
  mirrorGroup.position.set(ROOM - 0.25, -0.2, -0.7)
  mirrorGroup.rotation.y = -Math.PI / 2
  R.add(mirrorGroup)
  const mirror = new Reflector(new THREE.PlaneGeometry(5, 7), { textureWidth: 768, textureHeight: 1076, clipBias: 0.003, color: 0x8c939e })
  mirror.visible = false
  mirrorGroup.add(mirror)
  const frameMat = metal('#E8EEF6')
  for (const [g, p] of [[rbox(6.0, 0.55, 0.55, 0.2), [0, 3.75, 0.1]], [rbox(6.0, 0.55, 0.55, 0.2), [0, -3.75, 0.1]], [rbox(0.55, 8.0, 0.55, 0.2), [2.75, 0, 0.1]], [rbox(0.55, 8.0, 0.55, 0.2), [-2.75, 0, 0.1]]]) {
    const b = mesh(g, frameMat, { ol: 0.06 })
    b.position.set(...p)
    mirrorGroup.add(b)
  }
  const crest = mesh(new THREE.SphereGeometry(0.5, 20, 14), frameMat, { ol: 0.05 })
  crest.position.set(0, 4.3, 0.15)
  mirrorGroup.add(crest)
  const mirrorBack = new THREE.Mesh(new THREE.PlaneGeometry(5, 7), new THREE.MeshBasicMaterial({ color: '#C9D6E6' }))
  mirrorBack.position.z = -0.01
  mirrorGroup.add(mirrorBack)
  const tarnishMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, map: canvasTex(256, 360, (g, w, h) => {
    g.fillStyle = 'rgba(48,36,30,.86)'
    g.fillRect(0, 0, w, h)
    const r = rng(3)
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h, s = 10 + r() * 40
      const gr = g.createRadialGradient(x, y, 0, x, y, s)
      gr.addColorStop(0, r() > 0.5 ? 'rgba(20,14,12,.7)' : 'rgba(110,84,60,.45)')
      gr.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = gr
      g.fillRect(x - s, y - s, s * 2, s * 2)
    }
  }) })
  const tarnishPlane = new THREE.Mesh(new THREE.PlaneGeometry(5, 7), tarnishMat)
  tarnishPlane.position.z = 0.02
  tarnishPlane.raycast = () => {}
  mirrorGroup.add(tarnishPlane)

  // ---------- стол с проводами ----------
  const bench = new THREE.Group()
  bench.position.set(4.9, Y0, 4.2)
  R.add(bench)
  const TOP = 3.4
  const wood = (g, p, col = '#D9965F', ol = 0.07) => { const m = mesh(g, col, { ol }); m.position.set(...p); bench.add(m); return m }
  wood(rbox(5.6, 0.4, 4.2, 0.14), [0, TOP, 0])
  for (const x of [-2.4, 2.4]) for (const z of [-1.7, 1.7]) wood(rbox(0.35, TOP, 0.35, 0.08), [x, TOP / 2, z], '#B87444', 0.05)
  const TY = TOP + 0.2
  const bat = new THREE.Group()
  bat.position.set(-1.5, TY + 0.4, 0)
  bench.add(bat)
  const bb = mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.5, 28), '#3D3A5C', { ol: 0.05 })
  bb.rotation.z = Math.PI / 2
  bat.add(bb)
  const band = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 28), '#FFC83D', { ol: 0.05 })
  band.rotation.z = Math.PI / 2
  band.position.x = 0.52
  bat.add(band)
  const term = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 16), metal('#AEB8C6'), { ol: 0.03 })
  term.rotation.z = Math.PI / 2
  term.position.x = 0.86
  bat.add(term)
  const plus = plate(0.5, 0.5, textTex(100, 100, (c, w, h) => { c.font = "1000 90px 'Nunito Variable'"; c.fillText('+', w / 2, h / 2 + 6) }))
  plus.position.set(0.52, 0.43, 0)
  plus.rotation.x = -Math.PI / 2
  bat.add(plus)

  const WIRES = [
    { s: 'Ag', name: 'серебро', sigma: 63.0, color: '#E6ECF4', z: 1.5 },
    { s: 'Cu', name: 'медь', sigma: 59.6, color: '#F08A4B', z: 0.5 },
    { s: 'Au', name: 'золото', sigma: 45.2, color: '#FFC83D', z: -0.5 },
    { s: 'Al', name: 'алюминий', sigma: 37.7, color: '#C3CEDC', z: -1.5 },
  ]
  const eGeo = new THREE.SphereGeometry(0.09, 10, 8)
  const eMat = new THREE.MeshBasicMaterial({ color: '#29C6F5' })
  for (const w of WIRES) {
    const start = new THREE.Vector3(-0.55, TY + 0.4, 0)
    w.curve = new THREE.CatmullRomCurve3([start, new THREE.Vector3(0.2, TY + 0.14, w.z * 0.55), new THREE.Vector3(1.1, TY + 0.1, w.z), new THREE.Vector3(1.75, TY + 0.25, w.z)])
    bench.add(mesh(new THREE.TubeGeometry(w.curve, 48, 0.075, 8), metal(w.color), { ol: 0.025 }))
    const sock = mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.42, 18), metal('#AEB8C6'), { ol: 0.04 })
    sock.position.set(1.95, TY + 0.21, w.z)
    bench.add(sock)
    w.bulbMat = new THREE.MeshToonMaterial({ color: '#E3E9F2', gradientMap: GRAD, transparent: true, opacity: 0.55, emissive: '#FFB800', emissiveIntensity: 0 })
    const bulb = mesh(new THREE.SphereGeometry(0.44, 24, 16), w.bulbMat, { ol: 0.04 })
    bulb.position.set(1.95, TY + 0.86, w.z)
    bench.add(bulb)
    w.core = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), new THREE.MeshBasicMaterial({ color: '#9AA0AA' }))
    w.core.position.copy(bulb.position)
    bench.add(w.core)
    w.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false }))
    w.glow.position.copy(bulb.position)
    w.glow.scale.setScalar(3.2)
    bench.add(w.glow)
    const lab = plate(0.9, 0.5, textTex(180, 100, (c, ww, h) => {
      c.fillStyle = w.color; c.strokeStyle = INK; c.lineWidth = 7
      c.beginPath(); c.roundRect(4, 4, ww - 8, h - 8, 24); c.fill(); c.stroke()
      c.fillStyle = INK; c.font = "1000 60px 'Nunito Variable'"; c.fillText(w.s, ww / 2, h / 2 + 4)
    }))
    lab.rotation.x = -Math.PI / 2
    lab.position.set(1.0, TY + 0.02, w.z + 0.38)
    bench.add(lab)
    w.dots = []
    for (let i = 0; i < 7; i++) { const d = new THREE.Mesh(eGeo, eMat); d.visible = false; bench.add(d); w.dots.push({ m: d, o: i / 7 }) }
    w.t = 0
    w.b = 0
  }

  // ---------- люстра ----------
  const ch = new THREE.Group()
  ch.position.set(0, ROOM, -0.6)
  R.add(ch)
  const rod = mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 10), silver, { ol: 0.03 })
  rod.position.y = -1.2
  ch.add(rod)
  const hoop = mesh(new THREE.TorusGeometry(1.7, 0.14, 10, 48), silver, { ol: 0.04 })
  hoop.rotation.x = Math.PI / 2
  hoop.position.y = -2.5
  ch.add(hoop)
  const ball = mesh(new THREE.SphereGeometry(0.42, 20, 14), silver, { ol: 0.04 })
  ball.position.y = -2.5
  ch.add(ball)
  const flames = [flame]
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const c = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 12), '#FFF3E0', { ol: 0.03 })
    c.position.set(Math.cos(a) * 1.7, -2.1, Math.sin(a) * 1.7)
    ch.add(c)
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFD43B' }))
    f.scale.y = 1.6
    f.position.set(c.position.x, -1.66, c.position.z)
    ch.add(f)
    flames.push(f)
  }

  // ---------- состояние и действия ----------
  const state = { ion: false, tarnish: 0, current: false }
  const mascotWhite = new THREE.Color('#ffffff'), mascotDark = new THREE.Color('#6A5E55')

  const api = {
    ...base.api,
    stations: AG_STATIONS,
    tabs: AG_TABS,
    phrases: ['Эй, щекотно!', 'Я самый блестящий металл!', 'Из меня делают монеты и зеркала.', 'Меня можно вытянуть в тончайшую проволоку.'],
    setActive(on) { mirror.visible = on },
    async atomOff() {
      if (state.ion) return
      state.ion = true
      const e = atom.shells[4].els[0]
      atom.group.attach(e)
      const p0 = e.position.clone(), p1 = p0.clone().add(V([0.6, 1.2, 6.5]))
      tween(0.6, (k) => { atom.shells[4].ring.material.opacity = 0.95 * (1 - k); atom.tag.material.opacity = 1 - k })
      await tween(1.3, (k) => { e.position.lerpVectors(p0, p1, k); e.scale.setScalar(1 + k * 1.2) })
      await tween(0.25, (k) => e.scale.setScalar(2.2 * (1 - k)))
      e.visible = false
      atom.nuc.scale.setScalar(1.25)
      tween(0.5, (k) => atom.nuc.scale.setScalar(1.25 - 0.25 * k))
    },
    atomReset() {
      if (!state.ion) return
      state.ion = false
      const sh = atom.shells[4], e = sh.els[0]
      sh.g.add(e)
      e.position.set(sh.r, 0, 0)
      e.rotation.set(0, 0, 0)
      e.visible = true
      tween(0.5, (k) => { e.scale.setScalar(k); sh.ring.material.opacity = 0.95 * k; atom.tag.material.opacity = k })
    },
    tarnish(on) {
      const a = state.tarnish
      return tween(1.4, (k) => {
        state.tarnish = lerp(a, on ? 1 : 0, k)
        tarnishMat.opacity = 0.9 * state.tarnish
        mascot.mat.color.copy(mascotWhite).lerp(mascotDark, state.tarnish)
      })
    },
    current(on) { state.current = on },
    get ion() { return state.ion },
    get tarnished() { return state.tarnish > 0.5 },
    wires: WIRES,
    update(t, dt) {
      base.api.tickMascot(t, dt)
      // электроны на слоях
      for (const sh of atom.shells) sh.g.rotation.z += sh.speed * dt
      atom.tag.quaternion.copy(atom.shells[4].g.quaternion).invert()
      fcc.rotation.y += dt * 0.5
      fcc.rotation.x = 0.4
      ring.rotation.y += dt * 0.8
      for (const f of flames) f.scale.y = 1.5 + Math.sin(t * 9 + f.position.x * 3) * 0.15
      // ток по проводам
      for (const w of WIRES) {
        const target = state.current ? Math.pow((w.sigma - 30) / 33, 1.3) : 0
        w.b += (target - w.b) * Math.min(1, dt * 2.5)
        w.glow.material.opacity = w.b * 0.9
        w.bulbMat.emissiveIntensity = w.b * 1.2
        w.bulbMat.color.set('#E3E9F2').lerp(LIT, w.b)
        w.bulbMat.opacity = 0.55 + w.b * 0.4
        w.core.material.color.set('#9AA0AA').lerp(new THREE.Color('#FFE27A'), Math.min(1, w.b * 1.4))
        if (state.current) w.t += dt * 0.42 * (w.sigma / 63)
        for (const d of w.dots) {
          d.m.visible = state.current
          if (state.current) d.m.position.copy(w.curve.getPointAt((d.o + w.t) % 1))
        }
      }
    },
  }
  return api
}
