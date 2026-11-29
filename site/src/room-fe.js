import * as THREE from 'three'
import { brickTex, checkerTex } from './box.js'
import {
  Y0, baseRoom, sticker, tintMetal, workTable, jar, liquid, nail, anvil, hammer, burst, popIn, popOut,
  toon, metal, mesh, rbox, tween, lerp,
} from './room-kit.js'

const IRON = '#A9B3C2'
const RUST = new THREE.Color('#B5562A')

export const FE_STATIONS = {
  passport: { cam: [0, 2.6, 7.5], tgt: [0.6, -1.6, -4] },
  rust: { cam: [-1.0, 0.2, 5.4], tgt: [-4.6, -3.8, -0.6] },
  protect: { cam: [0.6, 1.0, 7.4], tgt: [5.0, -4.6, 4.0] },
  steel: { cam: [3.0, -1.2, 2.0], tgt: [5.4, -5.4, -5.2] },
}

function rustSpots(parent, n, y0, y1, r = 0.15) {
  const spots = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + i
    const s = mesh(new THREE.SphereGeometry(r, 10, 8), toon('#C4622D'), { ol: 0.015 })
    s.scale.set(1, 1.4, 0.45)
    s.position.set(Math.cos(a) * 0.13, y0 + ((i * 0.37) % 1) * (y1 - y0), Math.sin(a) * 0.13)
    s.rotation.y = Math.atan2(Math.cos(a), Math.sin(a))
    s.scale.multiplyScalar(0.001)
    parent.add(s)
    spots.push(s)
  }
  return spots
}

// образцы на наковальне
function ironRod() {
  const g = new THREE.Group()
  const m = metal('#9AA3B2')
  const halves = [-1, 1].map((s) => {
    const p = new THREE.Group()
    const c = mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.3, 14), m, { ol: 0.03 })
    c.rotation.z = Math.PI / 2
    c.position.x = s * 0.65
    p.add(c)
    p.position.y = 0.16
    g.add(p)
    return p
  })
  return { g, async hit() { await tween(0.3, (k) => { halves[0].rotation.z = -0.35 * k; halves[1].rotation.z = 0.35 * k }) }, reset() { halves.forEach((h) => (h.rotation.z = 0)) } }
}

function sword() {
  const g = new THREE.Group()
  const blade = mesh(rbox(2.6, 0.12, 0.42, 0.05), metal('#D9E1EC'), { ol: 0.03 })
  blade.position.set(0.3, 0.1, 0)
  const guard = mesh(rbox(0.16, 0.2, 1.0, 0.05), metal('#FFC83D'), { ol: 0.03 })
  guard.position.set(-1.05, 0.12, 0)
  const grip = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.8, 12), '#8B5A3C', { ol: 0.03 })
  grip.rotation.z = Math.PI / 2
  grip.position.set(-1.55, 0.12, 0)
  g.add(blade, guard, grip)
  return { g, async hit() { await tween(0.9, (k) => { g.rotation.x = Math.sin(k * 30) * 0.12 * (1 - k) }, (k) => k) }, reset() { g.rotation.x = 0 } }
}

function skillet() {
  const g = new THREE.Group()
  const m = metal('#4A4F5E')
  const pts = [[0, 0], [1.0, 0], [1.15, 0.38], [1.05, 0.38], [0.92, 0.1], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y))
  const halves = [0, 1].map((i) => {
    const h = new THREE.Group()
    h.add(mesh(new THREE.LatheGeometry(pts, 20, i * Math.PI, Math.PI), m, { ol: 0.03 }))
    g.add(h)
    return h
  })
  const handle = mesh(rbox(1.3, 0.14, 0.3, 0.06), m, { ol: 0.03 })
  handle.position.set(1.7, 0.3, 0)
  halves[0].add(handle)
  g.rotation.y = Math.PI / 2
  return {
    g,
    async hit(parent, pos) {
      burst(parent, pos, '#4A4F5E', { n: 12, spread: 2.2, rise: 1.2, size: 0.09, dur: 0.8 })
      await tween(0.5, (k) => { halves[0].position.z = 0.45 * k; halves[1].position.z = -0.45 * k; halves[0].rotation.x = 0.2 * k; halves[1].rotation.x = -0.2 * k })
    },
    reset() { halves.forEach((h) => { h.position.z = 0; h.rotation.x = 0 }) },
  }
}

function spoon() {
  const g = new THREE.Group()
  const m = metal('#EEF2F7')
  const bowl = mesh(new THREE.SphereGeometry(0.5, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m, { ol: 0.03 })
  bowl.scale.set(1.3, 0.35, 0.9)
  bowl.position.set(0.85, 0.2, 0)
  const handle = mesh(rbox(1.9, 0.1, 0.24, 0.05), m, { ol: 0.03 })
  handle.position.set(-0.55, 0.2, 0)
  g.add(bowl, handle)
  return { g, async hit() { await tween(0.8, (k) => { g.rotation.x = Math.sin(k * 26) * 0.1 * (1 - k) }, (k) => k) }, reset() { g.rotation.x = 0 } }
}

export function buildFeBox() {
  const base = baseRoom({
    z: 26, s: 'Fe', name: 'Железо', frame: '#9CC3F2', pedTop: '#9AA3B2',
    wallMap: brickTex('#D98E6E', '#F2D3C1'), floorMap: checkerTex('#E3E7EE', '#BCC5D3'), ceil: '#EEF1F6',
    panel: '#8C97AA', rail: '#F2D3C1', rug: ['#5B6172', '#F2D3C1', '#8C97AA', '#F2D3C1', '#5B6172', '#FFB27A', '#5B6172'],
    mascot: 'block', mascotColor: '#8E98A8', pedZ: -2.2,
  })
  const { R, add, mascot } = base
  // рыжие пятнышки ржавчины на боках жителя
  ;[[-1.56, -0.5, 0.3], [1.56, 0.4, -0.2], [-1.56, 0.6, -0.5], [1.56, -0.7, 0.4]].forEach(([x, y, z]) => {
    const sp = mesh(new THREE.SphereGeometry(0.26, 12, 8), toon('#C4622D'), { ol: 0.02 })
    sp.scale.set(0.3, 1, 1.3)
    sp.position.set(x, y, z)
    mascot.body.add(sp)
  })

  // ---------- ржавчина: три банки ----------
  const t1 = add(workTable(5.2, 2.6), [-4.6, Y0, -0.6])
  const TY = Y0 + t1.userData.top
  const jars = []
  ;[-1.65, 0, 1.65].forEach((dx, i) => {
    const j = add(jar(0.62, 2.3), [-4.6 + dx, TY, -0.6])
    const nailMat = tintMetal(IRON)
    const n = nail(0.62, nailMat)
    n.position.set(0.05, 0.12, 0)
    n.rotation.z = 0.12
    j.add(n)
    const spots = rustSpots(n, 7, 0.3, 1.8)
    let water = null
    if (i === 0) for (let k = 0; k < 9; k++) { const p = mesh(new THREE.SphereGeometry(0.12, 8, 6), '#FFFFFF', { ol: 0.015 }); p.position.set(Math.cos(k * 2.4) * 0.32, 0.1, Math.sin(k * 2.4) * 0.32); j.add(p) }
    if (i === 1) { water = liquid(0.56, 1.0, '#7CC6FF', 0.5); j.add(water) }
    if (i === 2) { water = liquid(0.56, 1.45, '#7CC6FF', 0.5); j.add(water); const oil = liquid(0.56, 0.3, '#FFC94D', 0.75); oil.position.y = 1.62; j.add(oil) }
    const lab = sticker(['сухой воздух', 'вода + воздух', 'вода под маслом'][i], { w: 1.5, h: 0.42 })
    lab.position.set(-4.6 + dx, TY + 0.01, 0.35)
    lab.rotation.x = -Math.PI / 2
    R.add(lab)
    jars.push({ nailMat, spots, water })
  })

  // ---------- защита: четыре гвоздя под дождём ----------
  const bench = add(workTable(5.6, 4.2), [4.9, Y0, 4.2])
  const BY = Y0 + bench.userData.top
  const KINDS = [
    { label: 'без защиты', mat: tintMetal(IRON) },
    { label: 'краска', mat: toon('#4F7CFF') },
    { label: 'цинк', mat: tintMetal('#C9D2DA') },
    { label: 'нержавейка', mat: tintMetal('#EEF2F7') },
  ]
  KINDS.forEach((k, i) => {
    const z = 2.7 + i * 1.0
    const n = nail(1, k.mat)
    n.rotation.z = Math.PI / 2
    n.position.set(6.0, BY + 0.42, z)
    R.add(n)
    k.nail = n
    if (i === 0) k.spots = rustSpots(n, 9, 0.2, 1.9, 0.17)
    if (i === 1) {
      const scratch = mesh(new THREE.SphereGeometry(0.2, 10, 8), toon('#C4622D'), { ol: 0.015 })
      scratch.scale.set(0.001, 0.001, 0.001)
      scratch.position.set(0, 1.0, 0.12)
      n.add(scratch)
      k.spots = [scratch]
    }
    if (i === 2) {
      k.spots = []
      for (let s = 0; s < 6; s++) { const w = mesh(new THREE.SphereGeometry(0.12, 8, 6), '#F7F7F7', { ol: 0.015 }); w.position.set(Math.cos(s * 2) * 0.12, 0.3 + s * 0.28, Math.sin(s * 2) * 0.12); w.scale.setScalar(0.001); n.add(w); k.spots.push(w) }
    }
    const lab = sticker(k.label, { w: 1.6, h: 0.42 })
    lab.rotation.x = -Math.PI / 2
    lab.position.set(3.0, BY + 0.01, z)
    R.add(lab)
  })
  const cloud = new THREE.Group()
  ;[[0, 0, 0, 0.9], [0.9, -0.15, 0.2, 0.7], [-0.9, -0.15, -0.1, 0.72], [0.35, 0.45, 0, 0.62], [-0.4, 0.35, 0.2, 0.6]].forEach(([x, y, z, r]) => {
    const s = mesh(new THREE.SphereGeometry(r, 18, 12), '#FFFFFF', { ol: 0.05 })
    s.position.set(x, y, z)
    cloud.add(s)
  })
  cloud.position.set(5.0, BY + 4.6, 4.2)
  cloud.scale.setScalar(0.001)
  cloud.visible = false
  R.add(cloud)
  const drops = []
  const dropGeo = new THREE.CapsuleGeometry(0.05, 0.22, 4, 6), dropMat = new THREE.MeshBasicMaterial({ color: '#4FA8F0' })
  for (let i = 0; i < 26; i++) {
    const d = new THREE.Mesh(dropGeo, dropMat)
    d.userData = { x: 3.4 + Math.random() * 3.2, z: 2.4 + Math.random() * 3.6, o: Math.random() }
    d.visible = false
    R.add(d)
    drops.push(d)
  }

  // ---------- кузница: печь, наковальня, молот ----------
  add(mesh(rbox(2.6, 4.6, 3.2, 0.3), '#9C5A43', { ol: 0.08 }), [6.6, Y0 + 2.3, -0.6])
  add(mesh(rbox(1.1, 7, 1.1, 0.2), '#8A4D39', { ol: 0.06 }), [7.2, Y0 + 8, -0.6])
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.5), new THREE.MeshBasicMaterial({ color: '#FF8A2B' }))
  fire.rotation.y = -Math.PI / 2
  fire.position.set(5.28, Y0 + 1.6, -0.6)
  R.add(fire)
  const coals = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshBasicMaterial({ color: '#FFD43B' }))
  coals.rotation.y = -Math.PI / 2
  coals.position.set(5.27, Y0 + 1.1, -0.6)
  R.add(coals)

  const smith = new THREE.Group()
  smith.position.set(5.4, Y0, -5.2)
  smith.rotation.y = Math.PI - 0.5
  R.add(smith)
  const av = anvil()
  smith.add(av)
  const AT = av.userData.top
  const ham = hammer()
  ham.group.position.set(3.0, AT + 0.72, 0)
  smith.add(ham.group)
  const post = mesh(rbox(0.4, AT + 0.72, 0.4, 0.08), '#B87444', { ol: 0.05 })
  post.position.set(3.0, (AT + 0.72) / 2, -0.35)
  smith.add(post)
  const hinge = mesh(new THREE.SphereGeometry(0.26, 14, 10), metal('#AEB8C6'), { ol: 0.04 })
  hinge.position.set(3.0, AT + 0.72, 0)
  smith.add(hinge)
  const SAMPLES = { iron: ironRod(), steel: sword(), cast: skillet(), stainless: spoon() }
  for (const s of Object.values(SAMPLES)) { s.g.position.y = AT; s.g.visible = false; s.g.scale.setScalar(0.001); smith.add(s.g) }
  let sample = 'steel'
  SAMPLES.steel.g.visible = true
  SAMPLES.steel.g.scale.setScalar(1)

  const st = { rust: 0, protect: 0, raining: false, busy: false }
  const api = {
    ...base.api,
    stations: FE_STATIONS,
    tabs: FE_TABS,
    phrases: ['Я самый нужный металл на Земле!', 'Из меня делают сталь и чугун.', 'Только не поливай меня водой…', 'Я есть даже у тебя в крови.'],
    get rusted() { return st.rust > 0.5 },
    get protectedDone() { return st.protect > 0.5 },
    get sample() { return sample },
    week(on) {
      const a = st.rust
      return tween(2.2, (k) => {
        st.rust = lerp(a, on ? 1 : 0, k)
        const j = jars[1]
        j.nailMat.color.set(IRON).lerp(RUST, st.rust)
        j.spots.forEach((s, i) => s.scale.setScalar(Math.max(0.001, Math.min(1, st.rust * 1.6 - i * 0.08))))
        j.water.material.color.set('#7CC6FF').lerp(new THREE.Color('#D9925C'), st.rust * 0.7)
      })
    },
    async rain() {
      if (st.busy) return
      st.busy = true
      if (st.protect > 0) await this.resetRain()
      cloud.visible = true
      await popIn(cloud)
      st.raining = true
      await tween(2.4, () => {})
      await tween(1.4, (k) => {
        st.protect = k
        const [plain, paint, zinc] = KINDS
        plain.mat.color.set(IRON).lerp(RUST, k)
        plain.spots.forEach((s, i) => s.scale.setScalar(Math.max(0.001, Math.min(1, k * 1.8 - i * 0.09))))
        paint.spots[0].scale.setScalar(Math.max(0.001, k))
        zinc.spots.forEach((s, i) => s.scale.setScalar(Math.max(0.001, Math.min(1, k * 1.5 - i * 0.08))))
      })
      st.raining = false
      burst(R, new THREE.Vector3(6.0, BY + 0.6, 5.7), '#FFFFFF', { n: 8, size: 0.08, rise: 1.4 })
      await popOut(cloud)
      st.busy = false
    },
    resetRain() {
      return tween(0.6, (k) => {
        st.protect = 1 - k
        KINDS[0].mat.color.set(IRON).lerp(RUST, 1 - k)
        for (const kd of KINDS) if (kd.spots) kd.spots.forEach((s) => s.scale.setScalar(Math.max(0.001, s.scale.x * (1 - k))))
      })
    },
    async pick(name) {
      if (name === sample || st.busy) return
      st.busy = true
      const old = SAMPLES[sample]
      await popOut(old.g)
      old.reset()
      sample = name
      await popIn(SAMPLES[name].g)
      st.busy = false
    },
    async strike() {
      if (st.busy) return
      st.busy = true
      const s = SAMPLES[sample]
      s.reset()
      const hitPos = smith.localToWorld(new THREE.Vector3(0, AT + 0.3, 0))
      R.worldToLocal(hitPos)
      await ham.hit(() => {
        burst(R, hitPos, '#FFB23E', { n: 14, spread: 2.4, rise: 2.2, size: 0.07, dur: 0.6 })
        s.hit(R, hitPos)
      })
      st.busy = false
    },
    update(t, dt) {
      base.api.tickMascot(t, dt)
      fire.material.color.setHSL(0.07 + Math.sin(t * 7) * 0.01, 1, 0.55 + Math.sin(t * 11) * 0.05)
      for (const d of drops) {
        d.visible = st.raining
        if (!st.raining) continue
        const k = (d.userData.o + t * 1.4) % 1
        d.position.set(d.userData.x, BY + 4.2 - k * 4.0, d.userData.z)
      }
    },
  }
  return api
}

// ---------- вкладки панели ----------
export const FE_TABS = [
  {
    id: 'passport', tab: 'Паспорт', station: 'passport', face: 0,
    say: 'Я Феррум, железо. Без меня не было бы ни рельсов, ни мостов!',
    html: () => `
      <div class="kick">Комната № 26</div>
      <h2>Железо <span>Ferrum</span></h2>
      <div class="stats">
        <div><b>55,85</b><span>атомная масса</span></div>
        <div><b>4 · VIIIB</b><span>период · группа</span></div>
        <div class="wide"><b>[Ar] 3d⁶ 4s²</b><span>электронная формула</span></div>
        <div><b>126 пм</b><span>радиус атома</span></div>
        <div><b>1,83</b><span>электроотрицательность</span></div>
        <div><b>7,87 г/см³</b><span>плотность</span></div>
        <div><b>1538 °C</b><span>плавится</span></div>
        <div><b>ОЦК</b><span>кристаллическая решётка</span></div>
        <div><b>+2, +3</b><span>степени окисления</span></div>
        <div class="wide"><b>FeO — основный, Fe₂O₃ — амфотерный</b><span>оксиды</span></div>
      </div>
      <div class="rec"><i>★</i><span><b>Рекордсмен:</b> самый используемый металл. Из железа и его сплавов делают почти всё, что выплавляют в мире.</span></div>
      <ul class="facts">
        <li>Каждые 45 минут из недр Земли извлекают столько железа, сколько золота добыли за всю историю.</li>
        <li>Ядро Земли состоит в основном из железа и никеля.</li>
        <li>Железо есть в гемоглобине: оно переносит кислород по крови.</li>
        <li>Его притягивает магнит, а в природе оно бывает почти только в рудах: магнетит Fe₃O₄, гематит Fe₂O₃.</li>
      </ul>`,
  },
  {
    id: 'rust', tab: 'Ржавчина', station: 'rust', face: -0.9,
    say: 'Три гвоздя, три банки. Угадай, какой заржавеет?',
    html: () => `
      <div class="kick">Коррозия</div>
      <h2>Где гвоздь заржавеет?</h2>
      <p>В первой банке сухой воздух, во второй вода и воздух, в третьей кипячёная вода под слоем масла: кислород к ней не попадает.</p>
      <div class="acts"><button class="cta small" id="r-go">Прошла неделя</button><button class="ghost" id="r-back" hidden>Начать заново</button></div>
      <div class="verdict no" id="r-res" hidden>
        <div class="eq">4Fe + 3O₂ + 6H₂O → 4Fe(OH)₃</div>
        Заржавел только средний гвоздь: для ржавчины нужны <b>и вода, и кислород</b> сразу.
      </div>
      <p><b>Коррозия</b> — разрушение металла от веществ вокруг него.</p>
      <div class="nums">
        <div><b>химическая</b><span>в сухих газах при нагреве: так раскалённое железо покрывается окалиной.</span></div>
        <div><b>электро­химическая</b><span>в воде и растворах, особенно там, где соприкасаются два разных металла.</span></div>
      </div>
      <div class="sum">Коррозия каждый год портит огромное количество металла: мосты, трубы, корабли, машины. Поэтому металл защищают.</div>`,
    mount(el, room, say) {
      const go = el.querySelector('#r-go'), back = el.querySelector('#r-back'), res = el.querySelector('#r-res')
      const done = () => { res.hidden = false; go.hidden = true; back.hidden = false }
      if (room.rusted) done()
      go.onclick = async () => { go.disabled = true; await room.week(true); done(); say('Вода и кислород вместе — и я ржавею!') }
      back.onclick = async () => { back.disabled = true; await room.week(false); res.hidden = true; go.hidden = false; go.disabled = false; back.hidden = true; back.disabled = false }
    },
  },
  {
    id: 'protect', tab: 'Защита', station: 'protect', face: 0.7,
    say: 'Четыре гвоздя под дождём. Кто продержится?',
    html: () => `
      <div class="kick">Защита от коррозии</div>
      <h2>Десять лет под дождём</h2>
      <p>Один гвоздь без защиты, второй покрашен, третий покрыт цинком, четвёртый из нержавеющей стали.</p>
      <div class="acts"><button class="cta small" id="p-go">Включить дождь</button></div>
      <ul class="facts" id="p-res" hidden>
        <li><b>Без защиты</b> — весь в ржавчине.</li>
        <li><b>Краска</b> не пускает воду, но там, где её поцарапали, железо ржавеет.</li>
        <li><b>Цинк</b> активнее железа и окисляется первым, белеет, а железо под ним целое.</li>
        <li><b>Нержавейка</b> — сплав железа с хромом и никелем. Хром покрывается плотной плёнкой оксида, и ржавчины нет.</li>
      </ul>`,
    mount(el, room, say) {
      const go = el.querySelector('#p-go'), res = el.querySelector('#p-res')
      if (room.protectedDone) res.hidden = false
      go.onclick = async () => {
        go.disabled = true
        res.hidden = true
        await room.rain()
        res.hidden = false
        go.disabled = false
        go.textContent = 'Ещё раз'
        say('Нержавейке хоть бы что!')
      }
    },
  },
  {
    id: 'steel', tab: 'Сталь и чугун', station: 'steel', face: 1.0,
    say: 'Добавь в меня углерод — и получится сплав!',
    html: () => `
      <div class="kick">Сплавы железа</div>
      <h2>Сталь и чугун</h2>
      <p><b>Сплав</b> — металл, в который добавили другие металлы или неметаллы. Сплав железа с углеродом бывает разным: всё решает, сколько углерода.</p>
      <div class="chips" id="s-pick">
        <button data-k="iron">Железо</button>
        <button data-k="steel">Сталь</button>
        <button data-k="cast">Чугун</button>
        <button data-k="stainless">Нержавейка</button>
      </div>
      <div class="verdict" id="s-info"></div>
      <div class="acts"><button class="cta small" id="s-hit">Ударить молотом</button></div>
      <div class="sum">Сплавы прочнее и полезнее чистых металлов. Поэтому чистое железо почти не используют, а стали в мире выплавляют больше, чем любого другого металла.</div>`,
    mount(el, room, say) {
      const INFO = {
        iron: ['C меньше 0,02%', 'Почти чистое железо мягкое: от удара гнётся и остаётся согнутым.', 'Гнусь, как пластилин…'],
        steel: ['C до 2,14%', 'Прочная и упругая: пружинит и возвращает форму. Рельсы, мосты, инструменты, мечи.', 'Сталь пружинит!'],
        cast: ['C больше 2,14%', 'Твёрдый, но хрупкий: от сильного удара колется. Из чугуна льют сковородки, батареи, люки.', 'Чугун раскололся!'],
        stainless: ['сталь + Cr и Ni', 'Хром и никель защищают от ржавчины. Ложки, кастрюли, хирургические инструменты.', 'Нержавейка не боится ни ударов, ни воды.'],
      }
      const info = el.querySelector('#s-info'), chips = el.querySelectorAll('#s-pick button')
      const show = (k) => {
        chips.forEach((b) => b.classList.toggle('on', b.dataset.k === k))
        info.innerHTML = `<b>${INFO[k][0]}.</b> ${INFO[k][1]}`
      }
      show(room.sample)
      chips.forEach((b) => (b.onclick = () => { show(b.dataset.k); room.pick(b.dataset.k) }))
      el.querySelector('#s-hit').onclick = async () => { await room.strike(); say(INFO[room.sample][2]) }
    },
  },
]
