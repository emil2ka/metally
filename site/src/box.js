import * as THREE from 'three'
import { INK, GRAD, toon, metal, mesh, rbox, canvasTex, plate } from './toon.js'

// Кубик-витрина. Внутри комната: x, y, z от −8 до 8, пол на y = −8, стекло спереди (z = 8).
// Снаружи — цветные стенки и рамка, как у обычного кубика таблицы.
export const ROOM = 8
export const OUTER = 19.2 // полный размер кубика в единицах комнаты

export function checkerTex(a, b, n = 8) {
  const t = canvasTex(512, 512, (g, w) => {
    const s = w / n
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? a : b
      g.fillRect(i * s, j * s, s, s)
    }
    g.strokeStyle = 'rgba(43,33,64,.18)'
    g.lineWidth = 3
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, w); g.stroke()
      g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke()
    }
  })
  return t
}

export function stripeTex(a, b) {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = a
    g.fillRect(0, 0, w, w)
    g.fillStyle = b
    for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 10, 0, 12, w)
  })
}

export function brickTex(brick, mortar) {
  const t = canvasTex(512, 512, (g, w) => {
    g.fillStyle = mortar
    g.fillRect(0, 0, w, w)
    const bh = 64, bw = 128
    for (let r = 0; r < w / bh; r++) for (let c = -1; c < w / bw + 1; c++) {
      const x = c * bw + (r % 2 ? bw / 2 : 0)
      g.fillStyle = brick
      g.globalAlpha = 0.85 + ((r * 7 + c * 13) % 5) * 0.03
      g.beginPath(); g.roundRect(x + 5, r * bh + 5, bw - 10, bh - 10, 10); g.fill()
    }
    g.globalAlpha = 1
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(2, 2)
  return t
}

export function tileTex(a, line) {
  const t = canvasTex(256, 256, (g, w) => {
    g.fillStyle = a
    g.fillRect(0, 0, w, w)
    g.strokeStyle = line
    g.lineWidth = 6
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, w); g.stroke()
      g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke()
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(2, 2)
  return t
}

function glassTex() {
  return canvasTex(512, 512, (g, w) => {
    g.fillStyle = 'rgba(220,240,255,.10)'
    g.fillRect(0, 0, w, w)
    g.save()
    g.translate(w / 2, w / 2)
    g.rotate(-0.7)
    g.fillStyle = 'rgba(255,255,255,.42)'
    g.fillRect(-170, -400, 46, 800)
    g.fillRect(-100, -400, 16, 800)
    g.fillStyle = 'rgba(255,255,255,.25)'
    g.fillRect(150, -400, 22, 800)
    g.restore()
  })
}

export function labelTex(z, s, name) {
  return canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = '#FFF8EE'
    g.strokeStyle = INK
    g.lineWidth = 10
    g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 40); g.fill(); g.stroke()
    g.fillStyle = INK
    g.textBaseline = 'middle'
    g.font = "900 54px 'Nunito Variable'"
    g.fillText(String(z), 40, h / 2 + 4)
    g.font = "1000 92px 'Nunito Variable'"
    g.fillText(s, 140, h / 2 + 6)
    g.font = "800 40px 'Nunito Variable'"
    g.globalAlpha = 0.75
    if (name) g.fillText(name, 140 + g.measureText(s).width * 2.3 + 20, h / 2 + 6)
  })
}

// opts: frame — цвет кубика снаружи; wall, floorA/floorB, ceil — цвета комнаты
export function buildBox(opts) {
  const group = new THREE.Group()
  const room = new THREE.Group()
  group.add(room)

  const shell = metal(opts.frame)
  const wallMat = new THREE.MeshToonMaterial({ map: opts.wallMap || stripeTex(opts.wall, opts.wall2 || opts.wall), gradientMap: GRAD })
  wallMat.map.wrapS = wallMat.map.wrapT = THREE.RepeatWrapping
  if (!opts.wallMap) wallMat.map.repeat.set(3, 1)
  const floorMat = new THREE.MeshToonMaterial({ map: opts.floorMap || checkerTex(opts.floorA, opts.floorB), gradientMap: GRAD })
  const ceilMat = toon(opts.ceil || '#F4F7FF')

  // стенка: внутренняя грань — цвет комнаты, остальные — металл кубика
  const T = 1.2, H = ROOM + T / 2, L = 2 * ROOM
  const slab = (w, h, d, inner, mat, pos) => {
    const mats = Array(6).fill(shell)
    mats[inner] = mat
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats)
    m.position.set(...pos)
    m.castShadow = true
    room.add(m)
    return m
  }
  slab(L + 2 * T, T, L + 2 * T, 2, floorMat, [0, -H, 0]) // пол (+y внутрь)
  slab(L + 2 * T, T, L + 2 * T, 3, ceilMat, [0, H, 0]) // потолок
  slab(T, L, L + 2 * T, 0, wallMat, [-H, 0, 0]) // левая (+x внутрь)
  slab(T, L, L + 2 * T, 1, wallMat, [H, 0, 0]) // правая
  slab(L, L, T, 4, wallMat, [0, 0, -H]) // задняя (+z внутрь)

  // рамка вокруг окна
  const R = 1.7, F = ROOM + T / 2
  const bars = [
    [rbox(OUTER - 0.2, R, R, 0.5), [0, F, F]],
    [rbox(OUTER - 0.2, R, R, 0.5), [0, -F, F]],
    [rbox(R, OUTER - 0.2, R, 0.5), [-F, 0, F]],
    [rbox(R, OUTER - 0.2, R, 0.5), [F, 0, F]],
  ]
  for (const [g, p] of bars) {
    const b = mesh(g, shell, { ol: 0.16, cast: true })
    b.position.set(...p)
    group.add(b)
  }
  // номер и символ на нижней планке
  const lab = plate(9.6, 3, labelTex(opts.z, opts.s, ''))
  lab.position.set(0, -F, F + R / 2 + 0.02)
  group.add(lab)

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(L, L), new THREE.MeshBasicMaterial({ map: glassTex(), transparent: true, depthWrite: false }))
  glass.position.z = ROOM + 0.3
  glass.renderOrder = 5
  glass.raycast = () => {}
  group.add(glass)

  const proxy = new THREE.Mesh(new THREE.BoxGeometry(OUTER, OUTER, OUTER), new THREE.MeshBasicMaterial({ visible: false }))
  group.add(proxy)

  return { group, room, glass, proxy }
}

// подставка-тумба для экспонатов
export function pedestal(r = 2.1, h = 3, top = '#E6ECF4') {
  const g = new THREE.Group()
  const body = mesh(new THREE.CylinderGeometry(r * 0.9, r, h, 40), '#FFF3E0', { ol: 0.09 })
  body.position.y = h / 2
  const cap = mesh(new THREE.CylinderGeometry(r * 1.08, r * 1.08, 0.45, 40), metal(top), { ol: 0.09 })
  cap.position.y = h + 0.2
  const foot = mesh(new THREE.CylinderGeometry(r * 1.15, r * 1.2, 0.45, 40), metal(top), { ol: 0.09 })
  foot.position.y = 0.22
  g.add(body, cap, foot)
  g.userData.top = h + 0.42
  return g
}

// табличка-вывеска на стене: число, символ, название
export function wallSign(z, s, name, color) {
  const g = new THREE.Group()
  const back = mesh(rbox(9, 3.8, 0.5, 0.6), '#FFF8EE', { ol: 0.12 })
  g.add(back)
  const tex = canvasTex(1024, 432, (c, w, h) => {
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.strokeStyle = INK
    c.lineWidth = 14
    c.beginPath(); c.roundRect(40, 66, 300, 300, 56); c.fill(); c.stroke()
    c.fillStyle = INK
    c.textAlign = 'center'
    c.font = "1000 190px 'Nunito Variable'"
    c.fillText(s, 190, 228)
    c.font = "900 64px 'Nunito Variable'"
    c.textAlign = 'left'
    c.fillText(String(z), 390, 140)
    c.font = "1000 120px 'Nunito Variable'"
    c.fillText(name, 384, 268)
  })
  const p = plate(8.6, 3.63, tex)
  p.position.z = 0.27
  g.add(p)
  return g
}

// мягкое пятно тени под предметом
const blobTex = canvasTex(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(43,33,64,.45)')
  r.addColorStop(1, 'rgba(43,33,64,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
})
export function blob(r) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  m.raycast = () => {}
  return m
}
