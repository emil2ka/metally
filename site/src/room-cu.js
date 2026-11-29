import * as THREE from 'three'
import {
  Y0, baseRoom, sticker, tintMetal, workTable, crucible, burner, burst, popIn, popOut,
  metal, mesh, rbox, tween, lerp, INK,
} from './room-kit.js'

const COPPER = '#F08A4B'
const PATINA = new THREE.Color('#5FC4A0')

export const CU_STATIONS = {
  passport: { cam: [0, 2.6, 7.5], tgt: [0.6, -1.6, -4] },
  electrons: { cam: [1.6, -0.6, 6.6], tgt: [-4.4, -2.9, -0.4] },
  alloys: { cam: [4.2, 0.8, 7.6], tgt: [4.7, -4.6, 3.6] },
  patina: { cam: [1.8, 0.4, 5.0], tgt: [4.4, -3.0, -4.4] },
}

function lathe(points, mat, ol = 0.04, seg = 36) {
  return mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat, { ol })
}

// стрелка-электрон на доске
function arrow(up) {
  const g = new THREE.Group()
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 8), new THREE.MeshBasicMaterial({ color: INK }))
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 10), new THREE.MeshBasicMaterial({ color: INK }))
  head.position.y = 0.26
  g.add(shaft, head)
  if (!up) g.rotation.z = Math.PI
  return g
}

// изделия из сплавов
function bell(mat) {
  const g = new THREE.Group()
  g.add(lathe([[0, 1.5], [0.25, 1.48], [0.33, 1.35], [0.45, 1.0], [0.55, 0.6], [0.78, 0.14], [0.88, 0], [0.76, 0], [0.62, 0.12], [0.44, 0.55], [0.34, 0.95], [0.22, 1.3], [0, 1.35]], mat))
  const loop = mesh(new THREE.TorusGeometry(0.18, 0.06, 8, 20), mat, { ol: 0.03 })
  loop.position.y = 1.62
  const clap = mesh(new THREE.SphereGeometry(0.16, 12, 10), mat, { ol: 0.03 })
  clap.position.y = 0.12
  g.add(loop, clap)
  return g
}
function key(mat) {
  const g = new THREE.Group()
  const ring = mesh(new THREE.TorusGeometry(0.36, 0.11, 10, 24), mat, { ol: 0.03 })
  ring.position.y = 1.55
  const shaft = mesh(rbox(0.16, 1.25, 0.16, 0.05), mat, { ol: 0.03 })
  shaft.position.y = 0.6
  g.add(ring, shaft)
  for (const [y, w] of [[0.12, 0.42], [0.42, 0.3]]) { const t = mesh(rbox(w, 0.16, 0.14, 0.04), mat, { ol: 0.03 }); t.position.set(w / 2, y, 0); g.add(t) }
  return g
}
function coins(mat) {
  const g = new THREE.Group()
  const geo = new THREE.CylinderGeometry(0.42, 0.42, 0.13, 28)
  for (let i = 0; i < 4; i++) { const c = mesh(geo, mat, { ol: 0.025 }); c.position.set(-0.25 + (i % 2) * 0.04, 0.07 + i * 0.14, 0); g.add(c) }
  const up = mesh(geo, mat, { ol: 0.025 })
  up.rotation.set(Math.PI / 2, 0, 0.25)
  up.position.set(0.55, 0.43, 0)
  g.add(up)
  return g
}

function liberty(mat, flameMat) {
  const g = new THREE.Group()
  const robe = mesh(new THREE.CylinderGeometry(0.45, 1.05, 3.4, 28), mat, { ol: 0.06 })
  robe.position.y = 1.7
  const shoulders = mesh(new THREE.CapsuleGeometry(0.32, 0.7, 6, 12), mat, { ol: 0.05 })
  shoulders.rotation.z = Math.PI / 2
  shoulders.position.y = 3.4
  const head = mesh(new THREE.SphereGeometry(0.42, 20, 14), mat, { ol: 0.05 })
  head.position.y = 3.98
  const crown = mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 24), mat, { ol: 0.03 })
  crown.rotation.x = Math.PI / 2
  crown.position.y = 4.16
  g.add(robe, shoulders, head, crown)
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + ((i - 3) / 3) * 1.25
    const sp = mesh(new THREE.ConeGeometry(0.07, 0.55, 8), mat, { ol: 0.02 })
    const dir = new THREE.Vector3(Math.cos(a) * 0.9, 0.6, -Math.sin(a) * 0.9).normalize()
    sp.position.set(Math.cos(a) * 0.48, 4.2, -Math.sin(a) * 0.48).addScaledVector(dir, 0.24)
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
    g.add(sp)
  }
  const arm = mesh(new THREE.CapsuleGeometry(0.16, 1.3, 6, 10), mat, { ol: 0.04 })
  arm.position.set(0.66, 4.15, 0)
  arm.rotation.z = -0.15
  const handle = mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.5, 12), mat, { ol: 0.03 })
  handle.position.set(0.78, 5.05, 0)
  const cup = mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.22, 16), mat, { ol: 0.03 })
  cup.position.set(0.8, 5.35, 0)
  const flame = mesh(new THREE.SphereGeometry(0.24, 14, 10), flameMat, { ol: 0.03 })
  flame.scale.y = 1.5
  flame.position.set(0.8, 5.65, 0)
  const tablet = mesh(rbox(0.5, 0.78, 0.16, 0.05), mat, { ol: 0.03 })
  tablet.position.set(-0.45, 2.95, 0.5)
  tablet.rotation.set(0.1, 0, 0.25)
  g.add(arm, handle, cup, flame, tablet)
  return g
}

export function buildCuBox() {
  const base = baseRoom({
    z: 29, s: 'Cu', name: 'Медь', frame: COPPER,
    wall: '#FFE2CF', wall2: '#FFD6BD', floorA: '#FFF3E0', floorB: '#F2B48E', ceil: '#FFF1E6',
    panel: '#E9A27B', rail: '#FFF3E0', rug: ['#C8653A', '#FFF3E0', '#F2B48E', '#FFF3E0', '#C8653A', '#7FD1B9', '#C8653A'],
    mascot: 'coin', mascotColor: COPPER, pedZ: -2.2,
  })
  const { R, add } = base

  // медные кастрюли на стене
  const pans = new THREE.Group()
  ;[[-6.4, 2.6, 0.7], [-4.6, 3.0, 0.9], [-2.9, 2.5, 0.6]].forEach(([x, y, r]) => {
    const p = mesh(new THREE.CylinderGeometry(r, r * 0.9, r * 0.8, 28), metal(COPPER), { ol: 0.05 })
    p.rotation.x = Math.PI / 2
    p.position.set(x, y, -7.4)
    const h = mesh(rbox(0.18, r * 1.4, 0.18, 0.06), metal('#C8653A'), { ol: 0.03 })
    h.position.set(x, y + r + r * 0.6, -7.55)
    pans.add(p, h)
  })
  R.add(pans)

  // ---------- доска с электронами ----------
  const easel = new THREE.Group()
  easel.position.set(-4.6, Y0, -0.4)
  easel.rotation.y = 0.45
  R.add(easel)
  for (const x of [-2.0, 2.0]) { const l = mesh(rbox(0.25, 6.4, 0.25, 0.06), '#B87444', { ol: 0.05 }); l.position.set(x, 3.2, -0.2); easel.add(l) }
  const board = mesh(rbox(5.4, 3.6, 0.3, 0.2), '#FFF8EE', { ol: 0.1 })
  board.position.y = 5.2
  easel.add(board)
  const BZ = 0.17
  const cells = []
  const cellX = [-2.0, -1.32, -0.64, 0.04, 0.72, 1.9]
  cellX.forEach((x) => {
    const c = mesh(rbox(0.6, 0.66, 0.08, 0.06), '#FFFFFF', { ol: 0.04 })
    c.position.set(x, 4.85, BZ)
    easel.add(c)
    cells.push(c)
  })
  const subLab = (t, x) => { const p = sticker(t, { w: 0.9, h: 0.42, bg: '#FFE0C8' }); p.position.set(x, 4.2, BZ + 0.05); easel.add(p) }
  subLab('3d', -0.64)
  subLab('4s', 1.9)
  const A = (x, up) => { const a = arrow(up); a.position.set(x + (up ? -0.12 : 0.12), 4.85, BZ + 0.08); easel.add(a); return a }
  for (let i = 0; i < 4; i++) { A(cellX[i], true); A(cellX[i], false) }
  A(cellX[4], true)
  A(cellX[5], true)
  const jumper = A(cellX[5], false)
  const fromP = jumper.position.clone(), toP = new THREE.Vector3(cellX[4] + 0.12, 4.85, BZ + 0.08)
  const fWait = sticker('Cu: 3d⁹ 4s² — так ждали', { w: 4.6, h: 0.62 })
  const fReal = sticker('Cu: 3d¹⁰ 4s¹ — так на самом деле', { w: 4.6, h: 0.62, bg: '#C9F2D9' })
  for (const f of [fWait, fReal]) { f.position.set(0, 6.4, BZ + 0.06); easel.add(f) }
  fReal.material.opacity = 0

  // ---------- сплавы: тигель на огне ----------
  const bench = add(workTable(5.6, 4.2), [4.9, Y0, 4.2])
  const BY = Y0 + bench.userData.top
  const CX = 4.5, CZ = 4.2
  add(burner(), [CX, BY, CZ])
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2
    const l = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), metal('#8C97AA'), { ol: 0.02 })
    l.position.set(CX + Math.cos(a) * 0.9, BY + 0.72, CZ + Math.sin(a) * 0.9)
    l.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15)
    R.add(l)
  }
  const ringStand = mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 32), metal('#8C97AA'), { ol: 0.02 })
  ringStand.rotation.x = Math.PI / 2
  ringStand.position.set(CX, BY + 1.45, CZ)
  R.add(ringStand)
  const cr = crucible()
  cr.group.scale.setScalar(0.85)
  cr.group.position.set(CX, BY + 1.38, CZ)
  R.add(cr.group)
  const meltTop = new THREE.Vector3(CX, BY + 2.3, CZ)
  const ALLOYS = {
    Sn: { metal: '#C8CED6', melt: '#FFB45A', color: '#C98B4A', make: bell },
    Zn: { metal: '#B9C8D8', melt: '#FFD45A', color: '#E8C25A', make: key },
    Ni: { metal: '#DCE0E5', melt: '#FFE8CF', color: '#DADFE6', make: coins },
  }
  const stand = mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.32, 28), '#FFF8EE', { ol: 0.05 })
  stand.position.set(6.8, BY + 0.16, CZ)
  R.add(stand)
  Object.entries(ALLOYS).forEach(([s, a], i) => {
    const z = 2.9 + i * 1.3
    const ing = mesh(rbox(0.95, 0.42, 0.55, 0.1), metal(a.metal), { ol: 0.04 })
    ing.position.set(2.75, BY + 0.21, z)
    R.add(ing)
    const lab = sticker(s, { w: 0.6, h: 0.36 })
    lab.rotation.x = -Math.PI / 2
    lab.position.y = 0.22
    ing.add(lab)
    a.ingot = ing
    a.home = ing.position.clone()
    a.obj = a.make(tintMetal(a.color))
    a.obj.position.set(6.8, BY + 0.32, CZ)
    a.obj.visible = false
    a.obj.scale.setScalar(0.001)
    R.add(a.obj)
  })

  // ---------- статуя, которая зеленеет ----------
  add(mesh(rbox(2.6, 2.2, 2.6, 0.2), '#F2E6D6', { ol: 0.07 }), [4.4, Y0 + 1.1, -4.4])
  const statueMat = tintMetal(COPPER)
  const statue = liberty(statueMat, metal('#FFC83D'))
  statue.position.set(4.4, Y0 + 2.2, -4.4)
  statue.rotation.y = -0.55
  R.add(statue)

  const st = { jumped: false, alloy: null, patina: 0, busy: false }
  const api = {
    ...base.api,
    stations: CU_STATIONS,
    tabs: CU_TABS,
    phrases: ['Я Купрум, медь!', 'По мне ток бежит почти как по серебру.', 'Из меня делают провода.', 'Я была одним из первых металлов человечества.'],
    get jumped() { return st.jumped },
    get alloy() { return st.alloy },
    get greened() { return st.patina > 0.5 },
    flip(on) {
      if (st.jumped === on) return Promise.resolve()
      st.jumped = on
      const a = on ? fromP : toP, b = on ? toP : fromP
      fWait.material.opacity = on ? 1 : 0
      return tween(1.2, (k) => {
        jumper.position.lerpVectors(a, b, k)
        jumper.position.y += Math.sin(k * Math.PI) * 0.9
        fWait.material.opacity = on ? 1 - k : k
        fReal.material.opacity = on ? k : 1 - k
      })
    },
    async pour(s) {
      if (st.busy) return
      st.busy = true
      const a = ALLOYS[s]
      if (st.alloy) await popOut(ALLOYS[st.alloy].obj)
      const p0 = a.ingot.position.clone()
      await tween(0.9, (k) => {
        a.ingot.position.lerpVectors(p0, meltTop, k)
        a.ingot.position.y += Math.sin(k * Math.PI) * 1.4
        a.ingot.rotation.z = k * 2
        a.ingot.scale.setScalar(1 - k * 0.7)
      })
      a.ingot.visible = false
      burst(R, meltTop, '#FFFFFF', { n: 10, size: 0.12, rise: 1.6 })
      const c0 = cr.melt.material.color.clone()
      await tween(0.7, (k) => cr.melt.material.color.copy(c0).lerp(new THREE.Color(a.melt), k))
      st.alloy = s
      await popIn(a.obj)
      a.ingot.position.copy(a.home)
      a.ingot.rotation.z = 0
      a.ingot.scale.setScalar(1)
      a.ingot.visible = true
      st.busy = false
    },
    age(on) {
      const a = st.patina
      return tween(on ? 3 : 1.2, (k) => {
        st.patina = lerp(a, on ? 1 : 0, k)
        statueMat.color.set(COPPER).lerp(PATINA, st.patina)
      })
    },
    update(t, dt) {
      base.api.tickMascot(t, dt)
      if (st.alloy) ALLOYS[st.alloy].obj.rotation.y += dt * 0.8
    },
  }
  return api
}

// ---------- вкладки панели ----------
export const CU_TABS = [
  {
    id: 'passport', tab: 'Паспорт', station: 'passport', face: 0,
    say: 'Привет! Я Купрум, медь. Красная, тёплая и очень полезная!',
    html: () => `
      <div class="kick">Комната № 29</div>
      <h2>Медь <span>Cuprum</span></h2>
      <div class="stats">
        <div><b>63,55</b><span>атомная масса</span></div>
        <div><b>4 · IB</b><span>период · группа</span></div>
        <div class="wide"><b>[Ar] 3d¹⁰ 4s¹</b><span>электронная формула (с «провалом»)</span></div>
        <div><b>128 пм</b><span>радиус атома</span></div>
        <div><b>1,90</b><span>электроотрицательность</span></div>
        <div><b>8,96 г/см³</b><span>плотность</span></div>
        <div><b>1085 °C</b><span>плавится</span></div>
        <div><b>ГЦК</b><span>кристаллическая решётка</span></div>
        <div><b>+1, +2</b><span>степени окисления</span></div>
        <div class="wide"><b>Cu₂O, CuO — основные</b><span>оксиды</span></div>
      </div>
      <div class="rec"><i>★</i><span><b>Рекордсмен:</b> второй после серебра по электропроводности, поэтому провода делают из меди.</span></div>
      <ul class="facts">
        <li>Один из первых металлов, который научился обрабатывать человек. Медному веку больше 6 тысяч лет.</li>
        <li>Латинское название — от острова Кипр, где её добывали в древности.</li>
        <li>Ионы меди убивают микробов: медные дверные ручки чище обычных.</li>
      </ul>`,
  },
  {
    id: 'electrons', tab: 'Электроны', station: 'electrons', face: -0.9,
    say: 'Один мой электрон любит прыгать!',
    html: () => `
      <div class="kick">Строение атома</div>
      <h2>Провал электрона</h2>
      <p>Обычно сначала заполняется 4s, потом 3d. Значит, у меди ждали бы <b>3d⁹ 4s²</b>.</p>
      <div class="acts"><button class="cta small" id="e-go">Провал электрона</button><button class="ghost" id="e-back" hidden>Как ждали</button></div>
      <div class="verdict yes" id="e-res" hidden>На самом деле у меди <b>3d¹⁰ 4s¹</b>: один электрон с 4s переходит на 3d. Полностью заполненный d-подуровень устойчивее.</div>
      <div class="nums">
        <div><b>Ag</b><span>серебро: 4d¹⁰ 5s¹ — такой же провал.</span></div>
        <div><b>Au</b><span>золото: 5d¹⁰ 6s¹ — и у него тоже.</span></div>
        <div><b>Cr</b><span>хром: 3d⁵ 4s¹ — наполовину заполненный d тоже устойчив.</span></div>
      </div>
      <div class="sum">На внешнем слое у меди остаётся один электрон. Отдав его, атом становится ионом Cu⁺, а отдав ещё и d-электрон — Cu²⁺.</div>`,
    mount(el, room, say) {
      const go = el.querySelector('#e-go'), back = el.querySelector('#e-back'), res = el.querySelector('#e-res')
      const done = () => { res.hidden = false; go.hidden = true; back.hidden = false }
      if (room.jumped) done()
      go.onclick = async () => { go.disabled = true; await room.flip(true); done(); go.disabled = false; say('Прыг! Так d-слою спокойнее.') }
      back.onclick = async () => { back.disabled = true; await room.flip(false); res.hidden = true; go.hidden = false; back.hidden = true; back.disabled = false }
    },
  },
  {
    id: 'alloys', tab: 'Сплавы', station: 'alloys', face: 0.7,
    say: 'Брось в тигель другой металл — получится сплав!',
    html: () => `
      <div class="kick">Сплавы меди</div>
      <h2>Тигель мастера</h2>
      <p>В тигле расплавленная медь. Выбери, какой металл добавить:</p>
      <div class="chips" id="a-pick">
        <button data-k="Sn">+ олово Sn</button>
        <button data-k="Zn">+ цинк Zn</button>
        <button data-k="Ni">+ никель Ni</button>
      </div>
      <div class="verdict" id="a-info" hidden></div>
      <div class="sum">Сплав получается, когда металлы плавят вместе. Чужие атомы мешают слоям скользить, поэтому сплав <b>твёрже и прочнее</b> чистой меди.</div>`,
    mount(el, room, say) {
      const INFO = {
        Sn: ['Бронза', 'Cu + Sn (олова до 20%)', 'Твёрже меди, хорошо льётся в формы и не боится воды. Колокола, памятники, медали. Её открытие дало название бронзовому веку.', 'Бом-м! Бронзовый колокол!'],
        Zn: ['Латунь', 'Cu + Zn (цинка до 45%)', 'Похожа на золото и легко обрабатывается. Ключи, краны, гильзы, трубы и саксофоны.', 'Латунь блестит как золото!'],
        Ni: ['Мельхиор', 'Cu + Ni (никеля около 20%)', 'Серебристый и не темнеет. Монеты и столовые приборы.', 'Мельхиор — для монет и ложек.'],
      }
      const info = el.querySelector('#a-info'), chips = el.querySelectorAll('#a-pick button')
      const show = (k) => {
        chips.forEach((b) => b.classList.toggle('on', b.dataset.k === k))
        const [n, f, d] = INFO[k]
        info.hidden = false
        info.innerHTML = `<b>${n}</b> = ${f}<br>${d}`
      }
      if (room.alloy) show(room.alloy)
      chips.forEach((b) => (b.onclick = async () => { show(b.dataset.k); await room.pour(b.dataset.k); say(INFO[b.dataset.k][3]) }))
    },
  },
  {
    id: 'patina', tab: 'Патина', station: 'patina', face: 1.0,
    say: 'Узнаёшь статую? Она из меди, как я!',
    html: () => `
      <div class="kick">Коррозия меди</div>
      <h2>Почему статуя зелёная</h2>
      <p>Статую Свободы в Нью-Йорке собрали из тонких медных листов. Сначала она была рыжей, как новая монета.</p>
      <div class="acts"><button class="cta small" id="g-go">Прошло 30 лет</button><button class="ghost" id="g-back" hidden>Как в 1886 году</button></div>
      <div class="verdict yes" id="g-res" hidden>
        <div class="eq">2Cu + O₂ + CO₂ + H₂O → (CuOH)₂CO₃</div>
        Медь медленно реагирует с воздухом и водой и покрывается зелёной <b>патиной</b>. Эта плёнка защищает металл от дальнейшего разрушения, поэтому статую не стали чистить.
      </div>`,
    mount(el, room, say) {
      const go = el.querySelector('#g-go'), back = el.querySelector('#g-back'), res = el.querySelector('#g-res')
      const done = () => { res.hidden = false; go.hidden = true; back.hidden = false }
      if (room.greened) done()
      go.onclick = async () => { go.disabled = true; await room.age(true); done(); go.disabled = false; say('Позеленела, зато не разрушается!') }
      back.onclick = async () => { back.disabled = true; await room.age(false); res.hidden = true; go.hidden = false; back.hidden = true; back.disabled = false }
    },
  },
]
