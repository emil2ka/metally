import * as THREE from 'three'
import {
  Y0, baseRoom, sticker, tintMetal, workTable, anvil, hammer, burst, popIn, popOut, lumpGeo, textTex,
  toon, metal, mesh, rbox, plate, tween, lerp, GRAD,
} from './room-kit.js'

const GOLD = '#FFC83D'

export const AU_STATIONS = {
  passport: { cam: [0, 2.6, 7.5], tgt: [0.6, -1.6, -4] },
  hammer: { cam: [2.8, -0.2, 2.6], tgt: [5.0, -3.0, -5.6] },
  probe: { cam: [0.6, 1.0, 7.4], tgt: [5.0, -4.6, 4.0] },
  acids: { cam: [-1.0, 0.2, 5.4], tgt: [-4.6, -3.8, -0.6] },
}

const ionTex = (sign, bg) => textTex(128, 128, (c, w) => {
  c.fillStyle = bg
  c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 4, 0, 7); c.fill()
  c.fillStyle = '#2B2140'
  c.font = "1000 92px 'Nunito Variable'"
  c.fillText(sign, w / 2, w / 2 + 6)
})

// голограмма решётки: ряды ионов; в металле между ними бегают электроны
function lattice(kind) {
  const g = new THREE.Group()
  const rows = []
  const plus = ionTex('+', GOLD), na = ionTex('+', '#B79CFF'), cl = ionTex('−', '#8EE08E')
  for (let r = 0; r < 3; r++) {
    const row = new THREE.Group()
    row.position.y = (1 - r) * 0.85
    for (let c = 0; c < 6; c++) {
      const salt = kind === 'salt'
      const isNa = (r + c) % 2 === 0
      const map = salt ? (isNa ? na : cl) : plus
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false }))
      s.scale.setScalar(salt ? (isNa ? 0.55 : 0.75) : 0.62)
      s.position.x = (c - 2.5) * 0.85
      row.add(s)
    }
    g.add(row)
    rows.push(row)
  }
  const dots = []
  if (kind === 'metal') {
    const dm = new THREE.SpriteMaterial({ color: '#29C6F5', depthWrite: false })
    for (let i = 0; i < 22; i++) {
      const d = new THREE.Sprite(dm)
      d.scale.setScalar(0.16)
      d.userData = { x: (Math.random() - 0.5) * 5, y: (Math.random() - 0.5) * 2.2, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2 }
      g.add(d)
      dots.push(d)
    }
  }
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), new THREE.MeshBasicMaterial({ color: '#BDF3FF', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }))
  frame.position.z = -0.05
  g.add(frame)
  return { g, rows, dots, frame }
}

function flask(liquidColor) {
  const g = new THREE.Group()
  const pts = [[0, 0], [0.78, 0], [0.82, 0.1], [0.3, 1.3], [0.25, 1.9], [0.32, 1.98]].map(([x, y]) => new THREE.Vector2(x, y))
  const glass = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), new THREE.MeshToonMaterial({ color: '#DDF3FF', gradientMap: GRAD, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }))
  glass.renderOrder = 3
  const lp = [[0, 0.03], [0.74, 0.03], [0.77, 0.12], [0.5, 0.75], [0, 0.75]].map(([x, y]) => new THREE.Vector2(x, y))
  const liq = new THREE.Mesh(new THREE.LatheGeometry(lp, 32), new THREE.MeshToonMaterial({ color: liquidColor, gradientMap: GRAD, transparent: true, opacity: 0.7 }))
  liq.renderOrder = 2
  const rim = mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 24), '#DDF3FF', { ol: 0.02 })
  rim.rotation.x = Math.PI / 2
  rim.position.y = 1.98
  g.add(liq, glass, rim)
  return { g, liq }
}

export function buildAuBox() {
  const base = baseRoom({
    z: 79, s: 'Au', name: 'Золото', frame: GOLD,
    wall: '#FFF0C7', wall2: '#FFE7AE', floorA: '#FFF6E2', floorB: '#F5D493', ceil: '#FFF6E2',
    panel: '#E9B94D', rail: '#FFF6E2', rug: ['#D9485F', '#FFF3E0', GOLD, '#FFF3E0', '#D9485F', '#FFE9A8', '#D9485F'],
    mascot: 'nugget', mascotColor: GOLD, pedZ: -2.2,
  })
  const { R, add } = base
  const gold = metal(GOLD)

  // горка слитков в углу
  const bar = rbox(1.5, 0.5, 0.75, 0.12)
  ;[[0, 0, 0], [1.6, 0, 0], [3.2, 0, 0], [0.8, 0.52, 0], [2.4, 0.52, 0], [1.6, 1.04, 0], [0.8, 0, 0.85], [2.4, 0, 0.85]].forEach(([x, y, z]) => {
    const b = mesh(bar, gold, { ol: 0.04 })
    b.position.set(-7.0 + x, Y0 + 0.25 + y, -6.9 + z)
    R.add(b)
  })

  // ---------- наковальня и голограмма решётки ----------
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
  const goldBar = mesh(rbox(1.3, 0.5, 0.7, 0.12), gold, { ol: 0.04 })
  goldBar.position.y = AT + 0.25
  smith.add(goldBar)
  const saltCube = mesh(rbox(0.8, 0.8, 0.8, 0.06), toon('#F4F8FF'), { ol: 0.04 })
  saltCube.position.y = AT + 0.4
  saltCube.visible = false
  smith.add(saltCube)
  const shards = []
  for (let i = 0; i < 8; i++) {
    const p = mesh(rbox(0.38, 0.38, 0.38, 0.03), toon('#F4F8FF'), { ol: 0.03 })
    p.userData.dir = new THREE.Vector3((i & 1 ? 1 : -1) * (0.6 + Math.random()), 0.8 + Math.random(), (i & 2 ? 1 : -1) * (0.6 + Math.random()))
    p.userData.home = new THREE.Vector3((i & 1 ? 0.2 : -0.2), AT + (i & 4 ? 0.6 : 0.2), (i & 2 ? 0.2 : -0.2))
    p.visible = false
    smith.add(p)
    shards.push(p)
  }
  const holo = new THREE.Group()
  holo.position.set(4.2, -0.9, -7.0)
  holo.rotation.y = -0.12
  R.add(holo)
  const metalL = lattice('metal'), saltL = lattice('salt')
  saltL.g.visible = false
  holo.add(metalL.g, saltL.g)
  const holoTag = sticker('металл: ионы + электронный газ', { w: 4.2, h: 0.5 })
  holoTag.position.y = 1.9
  holo.add(holoTag)
  const saltTag = sticker('соль NaCl: ионы + и −', { w: 4.2, h: 0.5, bg: '#E3F7E3' })
  saltTag.position.y = 1.9
  saltTag.visible = false
  holo.add(saltTag)

  // ---------- кольца разной пробы ----------
  const bench = add(workTable(5.6, 4.2), [4.9, Y0, 4.2])
  const BY = Y0 + bench.userData.top
  const RINGS = {
    999: { color: '#FFC21A' },
    750: { color: '#F5C860' },
    585: { color: '#EBA46A' },
  }
  Object.entries(RINGS).forEach(([k, r], i) => {
    const z = 2.8 + i * 1.4
    add(mesh(rbox(1.3, 0.45, 1.1, 0.2), '#D9485F', { ol: 0.04 }), [4.6, BY + 0.22, z])
    const ring = mesh(new THREE.TorusGeometry(0.42, 0.13, 14, 36), tintMetal(r.color), { ol: 0.035 })
    ring.position.set(4.6, BY + 0.98, z)
    R.add(ring)
    r.ring = ring
    r.y = ring.position.y
    const lab = sticker(k, { w: 1.0, h: 0.42 })
    lab.rotation.x = -Math.PI / 2
    lab.position.set(3.3, BY + 0.01, z)
    R.add(lab)
  })

  // ---------- кислоты ----------
  const t1 = add(workTable(5.2, 2.6), [-4.6, Y0, -0.6])
  const TY = Y0 + t1.userData.top
  const FL = [
    { label: 'HCl', color: '#E2F4FF' },
    { label: 'HNO₃', color: '#FFF3BF' },
    { label: 'HNO₃ + 3HCl', color: '#FFC27A' },
  ]
  FL.forEach((f, i) => {
    const x = -6.25 + i * 1.65
    const fl = flask(f.color)
    fl.g.position.set(x, TY, -0.6)
    R.add(fl.g)
    f.liq = fl.liq
    const piece = mesh(lumpGeo(i * 3, 2, 0.5), gold, { ol: 0.02 })
    piece.scale.setScalar(0.2)
    piece.position.set(x, TY + 2.45, -0.6)
    R.add(piece)
    f.piece = piece
    f.home = piece.position.clone()
    const lab = sticker(f.label, { w: 1.55, h: 0.42, bg: i === 2 ? '#FFE0C8' : '#FFF8EE' })
    lab.rotation.x = -Math.PI / 2
    lab.position.set(x, TY + 0.01, 0.35)
    R.add(lab)
  })

  const st = { sample: 'gold', hits: 0, busy: false, ring: null, dissolved: false, shifted: 0, broken: false }
  const shiftRows = (L, k) => { L.rows[0].position.x = k * 0.85 }

  const api = {
    ...base.api,
    stations: AU_STATIONS,
    tabs: AU_TABS,
    phrases: ['Я Аурум, золото!', 'Я никогда не ржавею.', 'Из одного грамма меня раскатают в лист с квадратный метр.', 'Я самый пластичный металл!'],
    get sample() { return st.sample },
    get ring() { return st.ring },
    get dissolved() { return st.dissolved },
    async pick(k) {
      if (k === st.sample || st.busy) return
      st.busy = true
      this.resetAnvil()
      st.sample = k
      const show = k === 'gold' ? goldBar : saltCube, hide = k === 'gold' ? saltCube : goldBar
      await popOut(hide)
      await popIn(show)
      metalL.g.visible = holoTag.visible = k === 'gold'
      saltL.g.visible = saltTag.visible = k === 'salt'
      st.busy = false
    },
    resetAnvil() {
      st.hits = 0
      st.broken = false
      goldBar.scale.set(1, 1, 1)
      goldBar.position.y = AT + 0.25
      shards.forEach((p) => (p.visible = false))
      saltCube.visible = st.sample === 'salt'
      saltCube.scale.setScalar(1)
      shiftRows(metalL, 0)
      shiftRows(saltL, 0)
      saltL.rows[0].position.y = 0.85
      saltL.frame.material.color.set('#BDF3FF')
    },
    async strike() {
      if (st.busy) return null
      st.busy = true
      if (st.sample === 'gold' && st.hits >= 3) this.resetAnvil()
      if (st.sample === 'salt' && st.broken) this.resetAnvil()
      const hitPos = smith.localToWorld(new THREE.Vector3(0, AT + 0.5, 0))
      R.worldToLocal(hitPos)
      let result = null
      await ham.hit(() => {
        burst(R, hitPos, st.sample === 'gold' ? '#FFE27A' : '#FFFFFF', { n: 12, spread: 2.2, rise: 1.8, size: 0.07, dur: 0.6 })
        if (st.sample === 'gold') {
          st.hits++
          const n = st.hits
          const sx = 1 + 0.42 * n, sy = 1 / (1 + 0.75 * n), sz = 1 + 0.3 * n
          const y0 = goldBar.scale.clone()
          tween(0.25, (k) => { goldBar.scale.set(lerp(y0.x, sx, k), lerp(y0.y, sy, k), lerp(y0.z, sz, k)); goldBar.position.y = AT + 0.25 * goldBar.scale.y })
          tween(0.6, (k) => shiftRows(metalL, Math.min(1, n * 0.34) * k + Math.min(1, (n - 1) * 0.34) * (1 - k)))
          result = n
        } else {
          st.broken = true
          saltCube.visible = false
          shards.forEach((p) => { p.visible = true; p.position.copy(p.userData.home) })
          tween(0.8, (k) => shards.forEach((p) => {
            p.position.copy(p.userData.home).addScaledVector(p.userData.dir, k * 1.2)
            p.position.y -= k * k * 1.6
            p.rotation.set(k * 3, k * 2, 0)
          }), (k) => k)
          tween(0.4, (k) => shiftRows(saltL, k)).then(() => {
            saltL.frame.material.color.set('#FF9C9C')
            return tween(0.5, (k) => { saltL.rows[0].position.y = 0.85 + k * 0.7 })
          })
          result = 'salt'
        }
      })
      st.busy = false
      return result
    },
    async choose(k) {
      if (st.ring === k) return
      const prev = st.ring
      st.ring = k
      if (prev) { const r = RINGS[prev]; tween(0.4, (t) => { r.ring.position.y = r.y + 0.9 * (1 - t) }) }
      const r = RINGS[k]
      await tween(0.5, (t) => { r.ring.position.y = r.y + 0.9 * t }, (t) => 1 - (1 - t) * (1 - t))
    },
    async dropGold() {
      if (st.busy) return
      st.busy = true
      if (st.dissolved) await this.resetAcids()
      await tween(0.7, (k) => FL.forEach((f) => { f.piece.position.copy(f.home); f.piece.position.y -= k * k * 2.3 }), (k) => k)
      await tween(0.4, () => {})
      const aq = FL[2]
      for (let i = 0; i < 4; i++) setTimeout(() => burst(R, aq.piece.position.clone().add(new THREE.Vector3(0, 0.2, 0)), '#FFFFFF', { n: 6, spread: 0.4, rise: 1.1, size: 0.06, dur: 0.7 }), i * 300)
      const c0 = aq.liq.material.color.clone()
      await tween(1.8, (k) => {
        aq.piece.scale.setScalar(0.2 * (1 - k) + 0.001)
        aq.liq.material.color.copy(c0).lerp(new THREE.Color('#FFD23D'), k)
      })
      aq.piece.visible = false
      st.dissolved = true
      st.busy = false
    },
    resetAcids() {
      FL.forEach((f) => { f.piece.visible = true; f.piece.scale.setScalar(0.2); f.piece.position.copy(f.home) })
      FL[2].liq.material.color.set(FL[2].color)
      st.dissolved = false
      return Promise.resolve()
    },
    update(t, dt) {
      base.api.tickMascot(t, dt)
      for (const d of metalL.dots) {
        const u = d.userData
        u.x += u.vx * dt; u.y += u.vy * dt
        if (Math.abs(u.x) > 2.6) u.vx *= -1
        if (Math.abs(u.y) > 1.2) u.vy *= -1
        d.position.set(u.x, u.y, 0.05)
      }
      if (st.ring) RINGS[st.ring].ring.rotation.y += dt * 1.6
    },
  }
  return api
}

// ---------- вкладки панели ----------
export const AU_TABS = [
  {
    id: 'passport', tab: 'Паспорт', station: 'passport', face: 0,
    say: 'Я Аурум, золото. Тяжёлое, мягкое и вечно блестящее!',
    html: () => `
      <div class="kick">Комната № 79</div>
      <h2>Золото <span>Aurum</span></h2>
      <div class="stats">
        <div><b>196,97</b><span>атомная масса</span></div>
        <div><b>6 · IB</b><span>период · группа</span></div>
        <div class="wide"><b>[Xe] 4f¹⁴ 5d¹⁰ 6s¹</b><span>электронная формула</span></div>
        <div><b>144 пм</b><span>радиус атома</span></div>
        <div><b>2,54</b><span>электроотрицательность</span></div>
        <div><b>19,3 г/см³</b><span>плотность</span></div>
        <div><b>1064 °C</b><span>плавится</span></div>
        <div><b>ГЦК</b><span>кристаллическая решётка</span></div>
        <div><b>+1, +3</b><span>степени окисления</span></div>
      </div>
      <div class="rec"><i>★</i><span><b>Рекордсмен:</b> самый пластичный и ковкий металл.</span></div>
      <ul class="facts">
        <li>Золото почти ни с чем не реагирует, поэтому в природе лежит самородками, а древние украшения блестят до сих пор.</li>
        <li>Всё золото, добытое людьми, поместилось бы в куб со стороной около 22 метров.</li>
        <li>Чистое золото слишком мягкое, поэтому в украшения добавляют медь или серебро.</li>
      </ul>`,
  },
  {
    id: 'hammer', tab: 'Молот', station: 'hammer', face: 1.0,
    say: 'Бей сильнее, я не расколюсь!',
    html: () => `
      <div class="kick">Металлическая связь</div>
      <h2>Почему металл гнётся</h2>
      <p>В металле положительные ионы стоят в узлах решётки, а между ними свободно бегают общие электроны — <b>электронный газ</b>. Он и склеивает ионы: это <b>металлическая связь</b>.</p>
      <div class="chips" id="h-pick"><button data-k="gold">Золото</button><button data-k="salt">Соль NaCl</button></div>
      <div class="acts"><button class="cta small" id="h-hit">Ударить молотом</button></div>
      <div class="verdict" id="h-res" hidden></div>
      <div class="sum">Тот же электронный газ даёт металлам <b>блеск</b> и <b>проводимость</b> тока и тепла.</div>`,
    mount(el, room, say) {
      const res = el.querySelector('#h-res'), chips = el.querySelectorAll('#h-pick button')
      const mark = (k) => chips.forEach((b) => b.classList.toggle('on', b.dataset.k === k))
      mark(room.sample)
      chips.forEach((b) => (b.onclick = async () => { mark(b.dataset.k); res.hidden = true; await room.pick(b.dataset.k) }))
      el.querySelector('#h-hit').onclick = async () => {
        const r = await room.strike()
        if (r === null) return
        res.hidden = false
        if (r === 'salt') {
          res.className = 'verdict no'
          res.innerHTML = '<b>Раскололась!</b> В соли ионы + и −. Слой сдвинулся, одинаковые заряды встали рядом и оттолкнулись — кристалл треснул.'
          say('Соль хрупкая, а я нет!')
        } else {
          res.className = 'verdict yes'
          res.innerHTML = r < 3
            ? `<b>Удар ${r}.</b> Слои ионов сдвинулись, но электронный газ их держит: золото расплющилось и не треснуло. Это <b>пластичность</b>.`
            : '<b>Почти фольга!</b> Из одного грамма золота раскатывают лист площадью около 1 м² — тоньше волоса в сотни раз.'
          say(r < 3 ? 'Ещё разок!' : 'Я стал фольгой!')
        }
      }
    },
  },
  {
    id: 'probe', tab: 'Проба', station: 'probe', face: 0.7,
    say: 'Три кольца. Угадай, где золота больше!',
    html: () => `
      <div class="kick">Сплавы золота</div>
      <h2>Что значит проба</h2>
      <p>Проба — сколько граммов чистого золота в 1000 г сплава. Выбери кольцо:</p>
      <div class="chips" id="p-pick"><button data-k="999">999</button><button data-k="750">750</button><button data-k="585">585</button></div>
      <div class="mix" id="p-mix" hidden></div>
      <div class="verdict" id="p-info" hidden></div>`,
    mount(el, room, say) {
      const MIX = {
        999: [[99.9, 'Au', '#FFC21A']],
        750: [[75, 'Au', '#FFC21A'], [12.5, 'Ag', '#DCE4EE'], [12.5, 'Cu', '#F08A4B']],
        585: [[58.5, 'Au', '#FFC21A'], [8, 'Ag', '#DCE4EE'], [33.5, 'Cu', '#F08A4B']],
      }
      const TXT = {
        999: ['Почти чистое золото.', 'Очень мягкое: гнётся пальцами и царапается. Из него делают слитки, а не кольца.'],
        750: ['Три четверти золота.', 'Твёрже и ярко-жёлтое. Дорогие украшения.'],
        585: ['Чуть больше половины золота.', 'Много меди, поэтому красноватое, твёрдое и дешевле. Самая частая проба украшений.'],
      }
      const mix = el.querySelector('#p-mix'), info = el.querySelector('#p-info'), chips = el.querySelectorAll('#p-pick button')
      const show = (k) => {
        chips.forEach((b) => b.classList.toggle('on', b.dataset.k === k))
        mix.hidden = false
        mix.innerHTML = MIX[k].map(([p, s, c]) => `<i style="--w:${p}%;--c:${c}"><b>${s} ${String(p).replace('.', ',')}%</b></i>`).join('')
        info.hidden = false
        info.innerHTML = `<b>${TXT[k][0]}</b> ${TXT[k][1]}`
      }
      if (room.ring) show(room.ring)
      chips.forEach((b) => (b.onclick = () => { show(b.dataset.k); room.choose(b.dataset.k); say(b.dataset.k === '585' ? 'Красноватое — это медь!' : b.dataset.k === '999' ? 'Чистое, но мягкое.' : 'Красивое и прочное!') }))
    },
  },
  {
    id: 'acids', tab: 'Кислоты', station: 'acids', face: -0.9,
    say: 'Меня не берёт почти ни одна кислота!',
    html: () => `
      <div class="kick">Химические свойства</div>
      <h2>Царская водка</h2>
      <p>Золото — один из самых неактивных металлов: оно стоит в самом конце ряда активности. Бросим по кусочку в три кислоты.</p>
      <div class="acts"><button class="cta small" id="c-go">Бросить золото</button></div>
      <div class="verdict yes" id="c-res" hidden>
        В соляной и азотной кислоте золото лежит целое. Растворяет его только <b>царская водка</b> — смесь HNO₃ и HCl (1 : 3):
        <div class="eq">Au + HNO₃ + 4HCl → H[AuCl₄] + NO + 2H₂O</div>
      </div>
      <div class="sum">Чем правее металл в ряду активности, тем труднее он отдаёт электроны и тем слабее его восстановительные свойства.</div>`,
    mount(el, room, say) {
      const go = el.querySelector('#c-go'), res = el.querySelector('#c-res')
      if (room.dissolved) { res.hidden = false; go.textContent = 'Ещё раз' }
      go.onclick = async () => { go.disabled = true; res.hidden = true; await room.dropGold(); res.hidden = false; go.disabled = false; go.textContent = 'Ещё раз'; say('Ой, царская водка… меня растворили!') }
    },
  },
]
