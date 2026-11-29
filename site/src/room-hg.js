import * as THREE from 'three'
import { tileTex, checkerTex } from './box.js'
import {
  Y0, baseRoom, sticker, tintMetal, workTable, jar, liquid, burst, popIn, textTex,
  toon, metal, mesh, rbox, tween, clamp, GRAD,
} from './room-kit.js'

const HG = '#EEF2F7'

export const HG_STATIONS = {
  passport: { cam: [0, 2.6, 7.5], tgt: [0.6, -1.6, -4] },
  melt: { cam: [4.4, 0.6, 7.6], tgt: [4.8, -4.6, 3.8], pcam: [4.8, 3.6, 7.6] },
  density: { cam: [-1.0, 0.2, 5.4], tgt: [-4.5, -3.8, -0.6] },
  vapor: { cam: [3.0, -3.0, 1.6], tgt: [4.8, -7.8, -5.2] },
}

// ползунок 0…1000 → температура: внизу шкала растянута, чтобы попасть в −39 °C и 30 °C
export const tFromS = (s) => Math.round(-60 + 3560 * Math.pow(s / 1000, 2.2))
export const sFromT = (t) => Math.round(1000 * Math.pow((t + 60) / 3560, 1 / 2.2))

const MELT = [
  { s: 'Hg', mp: -39, color: '#EEF2F7' },
  { s: 'Ga', mp: 30, color: '#D5DCE6' },
  { s: 'Na', mp: 98, color: '#E6E9EE' },
  { s: 'Pb', mp: 327, color: '#9AA3B2' },
  { s: 'Al', mp: 660, color: '#DCE2EA' },
  { s: 'Fe', mp: 1538, color: '#A9B3C2' },
  { s: 'W', mp: 3422, color: '#B9BDC4' },
]

const DENSE = {
  Fe: { rho: 7.87, make: () => mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.26, 6), metal('#A9B3C2'), { ol: 0.03 }), size: 0.26 },
  Pb: { rho: 11.3, make: () => { const m = mesh(new THREE.SphereGeometry(0.26, 16, 12), metal('#7E8796'), { ol: 0.03 }); m.scale.y = 1.3; return m }, size: 0.68 },
  Au: { rho: 19.3, make: () => mesh(new THREE.TorusGeometry(0.22, 0.08, 10, 24), metal('#FFC83D'), { ol: 0.03 }), size: 0.6 },
  Os: { rho: 22.6, make: () => mesh(rbox(0.42, 0.42, 0.42, 0.05), metal('#9FB3E0'), { ol: 0.03 }), size: 0.42 },
  Li: { rho: 0.53, make: () => mesh(rbox(0.36, 0.36, 0.36, 0.05), metal('#E8EBF0'), { ol: 0.03 }), size: 0.36 },
}

export function buildHgBox() {
  const base = baseRoom({
    z: 80, s: 'Hg', name: 'Ртуть', frame: '#9CC3F2', pedTop: '#B5E3DC',
    wallMap: tileTex('#E3F7F3', '#BFE6DF'), floorMap: checkerTex('#F3FFFD', '#A8DDD6'), ceil: '#F3FFFD',
    panel: '#7FCFC3', rail: '#F3FFFD', rug: ['#3FA597', '#F3FFFD', '#7FCFC3', '#F3FFFD', '#3FA597', '#FFD9A0', '#3FA597'],
    mascot: 'drop', mascotColor: HG, pedZ: -2.2,
  })
  const { R, add } = base

  // знак «осторожно» на стене
  const warn = sticker('!', { w: 1.6, h: 1.6, bg: '#FFD43B' })
  warn.position.set(5.4, -1.6, -7.62)
  R.add(warn)

  // ---------- плавление: плита и семь кубиков ----------
  const bench = add(workTable(5.6, 4.2), [4.9, Y0, 4.2])
  const BY = Y0 + bench.userData.top
  add(mesh(rbox(5.3, 0.3, 1.5, 0.1), '#3D3A5C', { ol: 0.05 }), [4.9, BY + 0.15, 4.0])
  const hot = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.25), new THREE.MeshBasicMaterial({ color: '#4A4760' }))
  hot.rotation.x = -Math.PI / 2
  hot.position.set(4.9, BY + 0.305, 4.0)
  R.add(hot)
  const PY = BY + 0.31
  MELT.forEach((m, i) => {
    const x = 2.65 + i * 0.75
    m.mat = tintMetal(m.color)
    const c = mesh(rbox(0.56, 0.56, 0.56, 0.08), m.mat, { ol: 0.03 })
    c.position.set(x, PY + 0.28, 4.0)
    R.add(c)
    m.cube = c
    m.f = m.s === 'Hg' ? 1 : 0
    const lab = sticker(`${m.s} ${m.mp}°`, { w: 0.72, h: 0.36 })
    lab.rotation.x = -Math.PI / 2
    lab.position.set(x, BY + 0.01, 5.1)
    R.add(lab)
  })
  const rdCanvas = document.createElement('canvas')
  rdCanvas.width = 512; rdCanvas.height = 200
  const rdTex = new THREE.CanvasTexture(rdCanvas)
  rdTex.colorSpace = THREE.SRGBColorSpace
  const readout = new THREE.Group()
  readout.add(mesh(rbox(2.7, 1.1, 0.3, 0.12), '#3D3A5C', { ol: 0.05 }))
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.95), new THREE.MeshBasicMaterial({ map: rdTex }))
  scr.position.z = 0.16
  readout.add(scr)
  readout.position.set(4.9, BY + 1.3, 2.55)
  R.add(readout)
  add(mesh(rbox(0.25, 0.8, 0.25, 0.06), '#3D3A5C', { ol: 0.03 }), [4.9, BY + 0.4, 2.55])
  let shownT = null
  const drawT = (T) => {
    if (T === shownT) return
    shownT = T
    const c = rdCanvas.getContext('2d')
    c.fillStyle = '#1D2B2A'; c.fillRect(0, 0, 512, 200)
    c.fillStyle = T > 500 ? '#FF9A5A' : '#7CFFD2'
    c.font = "1000 120px 'Nunito Variable'"
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(`${T} °C`, 256, 108)
    rdTex.needsUpdate = true
  }
  drawT(20)

  // ---------- плотность: ванночка с ртутью и стакан воды ----------
  const t1 = add(workTable(5.6, 3.0), [-4.5, Y0, -0.6])
  const TY = Y0 + t1.userData.top
  const BX = -5.9, BZ = -0.7
  const bowlPts = [[0, 0], [1.25, 0], [1.4, 0.15], [1.45, 0.85], [1.33, 0.85], [1.28, 0.2], [0, 0.18]].map(([x, y]) => new THREE.Vector2(x, y))
  add(mesh(new THREE.LatheGeometry(bowlPts, 40), '#FFF8EE', { ol: 0.05 }), [BX, TY, BZ])
  const surfY = TY + 0.7
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.3, 40), metal(HG, { spec: 1 }))
  pool.rotation.x = -Math.PI / 2
  pool.position.set(BX, surfY, BZ)
  R.add(pool)
  const glass = add(jar(0.55, 1.7), [-3.0, TY, -1.1])
  glass.add(liquid(0.5, 1.15, '#7CC6FF', 0.45))
  const waterY = TY + 1.17
  const items = {}
  ;['Fe', 'Pb', 'Au', 'Os', 'Li'].forEach((k, i) => {
    const d = DENSE[k]
    const o = d.make()
    o.position.set(-3.95 + i * 0.5, TY + d.size / 2 + 0.02, 0.4)
    R.add(o)
    const lab = sticker(k, { w: 0.46, h: 0.3 })
    lab.rotation.x = -Math.PI / 2
    lab.position.set(o.position.x, TY + 0.01, 0.78)
    R.add(lab)
    items[k] = { o, home: o.position.clone(), d, dropped: false, idx: i }
  })

  // ---------- разбитый градусник и капли ----------
  const BRX = 5.3, BRZ = -5.3
  const tube1 = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 12), toon('#E6F6FF'), { ol: 0.03 })
  tube1.rotation.set(0, 0.4, Math.PI / 2)
  tube1.position.set(BRX - 0.9, Y0 + 0.13, BRZ + 0.6)
  const tube2 = mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 12), toon('#E6F6FF'), { ol: 0.03 })
  tube2.rotation.set(0, -0.8, Math.PI / 2)
  tube2.position.set(BRX + 1.0, Y0 + 0.13, BRZ - 0.4)
  const bulb = mesh(new THREE.SphereGeometry(0.2, 12, 10), toon('#E6F6FF'), { ol: 0.03 })
  bulb.position.set(BRX - 2.0, Y0 + 0.2, BRZ + 0.95)
  R.add(tube1, tube2, bulb)
  const dropMat = metal(HG, { spec: 1 })
  const drops = []
  for (let i = 0; i < 14; i++) {
    const r = 0.07 + ((i * 37) % 10) * 0.012
    const m = mesh(new THREE.SphereGeometry(1, 14, 10), dropMat, { ol: 0.015 })
    m.scale.set(r, r * 0.65, r)
    const a = i * 2.39, d = 0.4 + ((i * 53) % 10) * 0.12
    m.position.set(BRX + Math.cos(a) * d, Y0 + r * 0.6, BRZ + Math.sin(a) * d)
    m.userData = { home: m.position.clone(), r }
    R.add(m)
    drops.push(m)
  }
  const bigDrop = mesh(new THREE.SphereGeometry(1, 20, 14), dropMat, { ol: 0.02 })
  const vol = drops.reduce((s, d) => s + d.userData.r ** 3, 0)
  const bigR = Math.cbrt(vol)
  bigDrop.position.set(BRX, Y0 + bigR * 0.6, BRZ)
  bigDrop.scale.set(0.001, 0.001, 0.001)
  R.add(bigDrop)
  const can = add(jar(0.6, 1.4), [2.9, Y0, -6.4])
  can.add(liquid(0.55, 0.8, '#7CC6FF', 0.45))
  const canLab = sticker('вода', { w: 0.9, h: 0.36 })
  canLab.position.set(2.9, Y0 + 0.7, -5.78)
  R.add(canLab)

  const st = { T: 20, collected: false, busy: false }
  const api = {
    ...base.api,
    stations: HG_STATIONS,
    tabs: HG_TABS,
    phrases: ['Я Гидраргирум — «жидкое серебро»!', 'Я единственный жидкий металл.', 'Не трогай меня руками!', 'Меня раньше наливали в градусники.'],
    get T() { return st.T },
    get collected() { return st.collected },
    get dropped() { return Object.keys(items).filter((k) => items[k].dropped) },
    setT(T) { st.T = T; drawT(T) },
    async drop(k) {
      const it = items[k]
      if (it.dropped || st.busy) return null
      st.busy = true
      it.dropped = true
      const inWater = k === 'Li'
      const off = [[-0.5, -0.3], [0.45, -0.35], [-0.2, 0.45], [0.4, 0.35]][Math.min(it.idx, 3)]
      const target = inWater ? new THREE.Vector3(-3.0, waterY, -1.1) : new THREE.Vector3(BX + off[0], surfY, BZ + off[1])
      const p0 = it.o.position.clone()
      const above = target.clone().add(new THREE.Vector3(0, 1.4, 0))
      await tween(0.6, (t) => { it.o.position.lerpVectors(p0, above, t); it.o.position.y += Math.sin(t * Math.PI) * 0.6 })
      const liquidRho = inWater ? 1 : 13.5
      const floats = it.d.rho < liquidRho
      const sub = floats ? it.d.rho / liquidRho : 1.6
      const endY = target.y + it.d.size * (0.5 - sub)
      await tween(0.55, (t) => { it.o.position.lerpVectors(above, new THREE.Vector3(target.x, endY, target.z), t) }, (t) => t * t)
      burst(R, target, inWater ? '#BFE6FF' : HG, { n: 7, spread: 0.6, rise: 0.8, size: 0.06, dur: 0.5 })
      if (!floats) it.o.visible = false
      st.busy = false
      return floats
    },
    resetDrops() {
      for (const it of Object.values(items)) { it.dropped = false; it.o.visible = true; it.o.position.copy(it.home) }
    },
    async collect() {
      if (st.busy) return
      st.busy = true
      if (st.collected) {
        drops.forEach((d) => { d.visible = true; d.position.copy(d.userData.home) })
        bigDrop.scale.set(0.001, 0.001, 0.001)
        bigDrop.position.set(BRX, Y0 + bigR * 0.6, BRZ)
        bigDrop.visible = true
      }
      let gathered = 0
      await Promise.all(drops.map((d, i) => new Promise((res) => setTimeout(async () => {
        const p0 = d.position.clone()
        await tween(0.5, (k) => d.position.lerpVectors(p0, bigDrop.position, k))
        d.visible = false
        gathered += d.userData.r ** 3
        const r = Math.cbrt(gathered)
        bigDrop.scale.set(r, r * 0.65, r)
        bigDrop.position.y = Y0 + r * 0.6
        res()
      }, i * 110))))
      const p0 = bigDrop.position.clone(), p1 = new THREE.Vector3(2.9, Y0 + 0.4, -6.4)
      await tween(0.9, (k) => { bigDrop.position.lerpVectors(p0, p1, k); bigDrop.position.y += Math.sin(k * Math.PI) * 2.2 })
      bigDrop.visible = false
      burst(R, new THREE.Vector3(2.9, Y0 + 1.0, -6.4), '#BFE6FF', { n: 8, size: 0.07, rise: 1 })
      st.collected = true
      st.busy = false
    },
    update(t, dt) {
      base.api.tickMascot(t, dt)
      const heat = clamp((st.T - 80) / 1500, 0, 1)
      hot.material.color.set('#4A4760').lerp(new THREE.Color('#FF5A2B'), heat)
      for (const m of MELT) {
        const want = st.T >= m.mp ? 1 : 0
        m.f += (want - m.f) * Math.min(1, dt * 3)
        const f = m.f
        m.cube.scale.set(1 + f * 0.95, 1 - f * 0.82, 1 + f * 0.75)
        m.cube.position.y = PY + 0.28 * m.cube.scale.y
        const glow = clamp((st.T - 500) / 1800, 0, 0.85)
        m.mat.color.set(m.color).lerp(new THREE.Color('#FF7A2E'), glow)
      }
      const wob = Math.sin(t * 3) * 0.015
      pool.scale.set(1 + wob, 1 - wob, 1)
    },
  }
  return api
}

// ---------- вкладки панели ----------
export const HG_TABS = [
  {
    id: 'passport', tab: 'Паспорт', station: 'passport', face: 0,
    say: 'Я Гидраргирум, ртуть. Металл, который течёт!',
    html: () => `
      <div class="kick">Комната № 80</div>
      <h2>Ртуть <span>Hydrargyrum</span></h2>
      <div class="stats">
        <div><b>200,59</b><span>атомная масса</span></div>
        <div><b>6 · IIB</b><span>период · группа</span></div>
        <div class="wide"><b>[Xe] 4f¹⁴ 5d¹⁰ 6s²</b><span>электронная формула</span></div>
        <div><b>151 пм</b><span>радиус атома</span></div>
        <div><b>2,00</b><span>электроотрицательность</span></div>
        <div><b>13,5 г/см³</b><span>плотность</span></div>
        <div><b>−39 °C</b><span>плавится</span></div>
        <div><b>357 °C</b><span>кипит</span></div>
        <div><b>+1, +2</b><span>степени окисления</span></div>
      </div>
      <div class="rec"><i>★</i><span><b>Рекордсмен:</b> самый легкоплавкий металл и единственный, который жидкий при комнатной температуре.</span></div>
      <ul class="facts">
        <li>Латинское название значит «жидкое серебро».</li>
        <li>В природе ртуть встречается в красном минерале киновари HgS.</li>
        <li>Ртуть растворяет многие металлы. Такие сплавы называют амальгамами.</li>
        <li>Пары ртути ядовиты, поэтому ртутные градусники заменяют электронными.</li>
      </ul>`,
  },
  {
    id: 'melt', tab: 'Плавление', station: 'melt', face: 0.7,
    say: 'Подкрути температуру и смотри, кто растает!',
    html: () => `
      <div class="kick">Температура плавления</div>
      <h2>Кто растает первым</h2>
      <p>На плите семь металлов. Двигай ползунок температуры:</p>
      <div class="range"><input type="range" min="0" max="1000" id="m-r"><b id="m-v"></b></div>
      <div class="verdict" id="m-res"></div>
      <div class="nums">
        <div><b>−39 °C</b><span>ртуть Hg — самый легкоплавкий металл.</span></div>
        <div><b>30 °C</b><span>галлий Ga тает прямо в руке.</span></div>
        <div><b>3422 °C</b><span>вольфрам W — самый тугоплавкий: из него нити ламп накаливания.</span></div>
      </div>`,
    mount(el, room, say) {
      const MP = [['Hg', -39, 'ртуть'], ['Ga', 30, 'галлий'], ['Na', 98, 'натрий'], ['Pb', 327, 'свинец'], ['Al', 660, 'алюминий'], ['Fe', 1538, 'железо'], ['W', 3422, 'вольфрам']]
      const r = el.querySelector('#m-r'), v = el.querySelector('#m-v'), res = el.querySelector('#m-res')
      let lastMelted = -1
      const upd = (talk) => {
        const T = tFromS(+r.value)
        room.setT(T)
        v.textContent = `${T} °C`
        const melted = MP.filter((m) => T >= m[1])
        res.className = 'verdict ' + (melted.length === MP.length ? 'no' : 'yes')
        res.innerHTML = melted.length === 0
          ? '<b>Всё твёрдое.</b> Даже ртуть замёрзла: ниже −39 °C она твёрдая.'
          : melted.length === MP.length
            ? '<b>Расплавилось всё!</b> Даже вольфрам. Выше 3422 °C твёрдых металлов на плите не осталось.'
            : `<b>Жидкие:</b> ${melted.map((m) => m[2]).join(', ')}. <b>Твёрдые:</b> ${MP.filter((m) => T < m[1]).map((m) => m[2]).join(', ')}.`
        if (talk && melted.length > lastMelted && melted.length > 0) say(`Тает ${melted[melted.length - 1][2]}!`)
        lastMelted = melted.length
      }
      r.value = sFromT(room.T)
      upd(false)
      r.oninput = () => upd(true)
    },
  },
  {
    id: 'density', tab: 'Плотность', station: 'density', face: -0.9,
    say: 'Я такая тяжёлая, что железо во мне плавает!',
    html: () => `
      <div class="kick">Плотность</div>
      <h2>Кто утонет в ртути</h2>
      <p>Плотность ртути <b>13,5 г/см³</b>. Всё, что легче, в ней плавает, — даже железо. Бросай:</p>
      <div class="chips" id="d-pick">
        <button data-k="Fe">Fe 7,9</button><button data-k="Pb">Pb 11,3</button><button data-k="Au">Au 19,3</button><button data-k="Os">Os 22,6</button><button data-k="Li">Li 0,53 → в воду</button>
      </div>
      <div class="verdict" id="d-res" hidden></div>
      <div class="acts"><button class="ghost" id="d-back">Вернуть всё</button></div>
      <div class="nums">
        <div><b>0,53</b><span>литий Li — самый лёгкий металл, вдвое легче воды.</span></div>
        <div><b>22,6</b><span>осмий Os — самый тяжёлый металл.</span></div>
      </div>`,
    mount(el, room, say) {
      const NAME = { Fe: 'Железо', Pb: 'Свинец', Au: 'Золото', Os: 'Осмий', Li: 'Литий' }
      const res = el.querySelector('#d-res'), chips = el.querySelectorAll('#d-pick button')
      const mark = () => chips.forEach((b) => b.classList.toggle('on', room.dropped.includes(b.dataset.k)))
      mark()
      chips.forEach((b) => (b.onclick = async () => {
        const k = b.dataset.k
        const floats = await room.drop(k)
        if (floats === null) return
        mark()
        res.hidden = false
        res.className = 'verdict ' + (floats ? 'yes' : 'no')
        res.innerHTML = k === 'Li'
          ? '<b>Литий плавает даже в воде!</b> Его плотность 0,53 г/см³ — вдвое меньше, чем у воды.'
          : floats ? `<b>${NAME[k]} плавает!</b> Он легче ртути.` : `<b>${NAME[k]} утонул.</b> Он тяжелее ртути.`
        say(floats ? 'Плыви, кораблик!' : 'Бульк!')
      }))
      el.querySelector('#d-back').onclick = () => { room.resetDrops(); mark(); res.hidden = true }
    },
  },
  {
    id: 'vapor', tab: 'Пары', station: 'vapor', face: 1.0,
    say: 'Разбился градусник! Не паникуй, слушай.',
    html: () => `
      <div class="kick">Осторожно</div>
      <h2>Разбился градусник</h2>
      <p>Ртуть испаряется уже при комнатной температуре, а её <b>пары ядовиты</b>. Капли раскатились по полу.</p>
      <div class="acts"><button class="cta small" id="v-go">Собрать ртуть</button></div>
      <ul class="facts">
        <li>Выведи всех из комнаты и открой окно.</li>
        <li>Капли собирай бумагой, скотчем или шприцем в банку с водой: под водой ртуть не испаряется.</li>
        <li><b>Нельзя</b> пылесосить и мести веником: ртуть разлетится мельчайшими каплями.</li>
        <li>Позвони 112: спасатели проверят комнату.</li>
      </ul>`,
    mount(el, room, say) {
      const go = el.querySelector('#v-go')
      if (room.collected) go.textContent = 'Ещё раз'
      go.onclick = async () => { go.disabled = true; await room.collect(); go.disabled = false; go.textContent = 'Ещё раз'; say('Капли сливаются в одну — это поверхностное натяжение.') }
    },
  },
]
