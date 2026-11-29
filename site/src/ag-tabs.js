// вкладки панели в комнате серебра; station — куда летит камера, say — что говорит житель
export const AG_TABS = [
  {
    id: 'passport',
    tab: 'Паспорт',
    station: 'passport',
    face: 0,
    say: 'Привет! Я серебро, Ag. Заходи, тут всё моё!',
    html: () => `
      <div class="kick">Комната № 47</div>
      <h2>Серебро <span>Argentum</span></h2>
      <div class="stats">
        <div><b>107,87</b><span>атомная масса</span></div>
        <div><b>5 · IB</b><span>период · группа</span></div>
        <div class="wide"><b>[Kr] 4d¹⁰ 5s¹</b><span>электронная формула</span></div>
        <div><b>144 пм</b><span>радиус атома</span></div>
        <div><b>1,93</b><span>электроотрицательность</span></div>
        <div><b>10,5 г/см³</b><span>плотность</span></div>
        <div><b>962 °C</b><span>плавится</span></div>
        <div><b>ГЦК</b><span>кристаллическая решётка</span></div>
        <div><b>+1</b><span>степень окисления</span></div>
      </div>
      <div class="rec"><i>★</i><span><b>Рекордсмен:</b> лучше всех металлов проводит ток и тепло и сильнее всех отражает свет.</span></div>
      <ul class="facts">
        <li>Название от греческого <em>argos</em> — «светлый, блестящий». Аргентина — «серебряная страна».</li>
        <li>«Золотая» олимпийская медаль почти вся из серебра: сверху только 6 г золота.</li>
        <li>В природе встречается самородками и в руде аргентите Ag₂S.</li>
        <li>Ионы Ag⁺ убивают бактерии, поэтому серебром покрывают бинты и фильтры для воды.</li>
      </ul>`,
  },
  {
    id: 'atom',
    tab: 'Атом',
    station: 'atom',
    face: -0.9,
    say: 'Мой внешний электрон всего один. Отдам его легко!',
    html: () => `
      <div class="kick">Строение атома</div>
      <h2>Один электрон снаружи</h2>
      <p>У серебра 47 электронов на пяти слоях: <b>2, 8, 18, 18, 1</b>. На внешнем слое всего один электрон <b>5s¹</b>, и он дальше всех от ядра.</p>
      <div class="eq">Ag⁰ − 1ē → Ag⁺</div>
      <div class="acts">
        <button class="cta small" id="a-off">Оторвать электрон</button>
        <button class="ghost" id="a-back" hidden>Вернуть</button>
      </div>
      <div class="verdict yes" id="a-res" hidden><b>Готово!</b> Атом стал ионом <b>Ag⁺</b>: заряд +1, внешнего слоя больше нет.</div>
      <div class="nums">
        <div><b>731</b><span>кДж/моль — энергия ионизации. У хлора 1251: неметалл держит электроны крепче.</span></div>
        <div><b>126</b><span>кДж/моль — сродство к электрону. У хлора 349: металлу принимать электроны невыгодно.</span></div>
        <div><b>144 → 115</b><span>пм — радиус атома и иона Ag⁺. Без внешнего слоя частица меньше.</span></div>
      </div>
      <div class="sum">Металлы легко отдают внешние электроны и становятся положительными ионами. Поэтому в реакциях они <b>восстановители</b>.</div>`,
    mount(el, room, say) {
      const off = el.querySelector('#a-off'), back = el.querySelector('#a-back'), res = el.querySelector('#a-res')
      off.onclick = async () => {
        off.disabled = true
        say('Лети! Теперь я Ag⁺.')
        await room.atomOff()
        res.hidden = false
        off.hidden = true
        back.hidden = false
      }
      if (room.ion) { res.hidden = false; off.hidden = true; back.hidden = false }
      back.onclick = () => {
        room.atomReset()
        res.hidden = true
        off.hidden = false
        off.disabled = false
        back.hidden = true
      }
    },
  },
  {
    id: 'mirror',
    tab: 'Зеркало',
    station: 'mirror',
    face: 1.45,
    say: 'Посмотри, как я блещу!',
    html: () => `
      <div class="kick">Металлический блеск</div>
      <h2>Самое честное зеркало</h2>
      <p>Серебро отражает около <b>95%</b> видимого света — больше всех металлов. Поэтому зеркала веками покрывали тонким слоем серебра.</p>
      <p>Блеск металлам дают <b>свободные электроны</b>: они отбрасывают свет обратно.</p>
      <div class="acts">
        <button class="cta small" id="m-dark">Подышать сероводородом</button>
        <button class="ghost" id="m-clean" hidden>Почистить</button>
      </div>
      <div class="verdict no" id="m-res" hidden>
        <div class="eq">4Ag + 2H₂S + O₂ → 2Ag₂S + 2H₂O</div>
        Чёрный налёт — сульфид серебра. Это <b>коррозия</b>: металл разрушается от веществ вокруг. Поэтому серебряные ложки темнеют от варёных яиц, в них есть сероводород.
      </div>`,
    mount(el, room, say) {
      const dark = el.querySelector('#m-dark'), clean = el.querySelector('#m-clean'), res = el.querySelector('#m-res')
      dark.onclick = async () => {
        dark.disabled = true
        await room.tarnish(true)
        say('Ой… я потемнел. Почисти меня!')
        res.hidden = false
        dark.hidden = true
        clean.hidden = false
      }
      if (room.tarnished) { res.hidden = false; dark.hidden = true; clean.hidden = false }
      clean.onclick = async () => {
        clean.disabled = true
        await room.tarnish(false)
        say('Снова блещу!')
        res.hidden = true
        clean.hidden = true
        clean.disabled = false
        dark.hidden = false
        dark.disabled = false
      }
    },
  },
  {
    id: 'current',
    tab: 'Ток',
    station: 'current',
    face: 0.7,
    say: 'Спорим, по моему проводу ток бежит быстрее всех?',
    html: () => `
      <div class="kick">Электропроводность</div>
      <h2>Гонка проводов</h2>
      <p>К одной батарейке подключили четыре одинаковые проволоки: из серебра, меди, золота и алюминия. Чья лампочка загорится ярче?</p>
      <div class="acts"><button class="cta small" id="c-on">Включить ток</button></div>
      <ol class="race" id="c-res" hidden>
        <li style="--w:100%"><i style="--c:#E6ECF4">Ag</i><span>серебро</span><b>63</b></li>
        <li style="--w:95%"><i style="--c:#F08A4B">Cu</i><span>медь</span><b>60</b></li>
        <li style="--w:72%"><i style="--c:#FFC83D">Au</i><span>золото</span><b>45</b></li>
        <li style="--w:60%"><i style="--c:#C3CEDC">Al</i><span>алюминий</span><b>38</b></li>
      </ol>
      <p class="note" id="c-unit" hidden>Числа — электропроводность, млн сименс на метр.</p>
      <div class="sum" id="c-sum" hidden>Серебро — чемпион по электропроводности. Но провода делают из меди: она проводит почти так же, а стоит примерно в 100 раз дешевле.</div>`,
    mount(el, room, say) {
      const on = el.querySelector('#c-on')
      const show = () => {
        on.textContent = 'Выключить ток'
        ;['#c-res', '#c-unit', '#c-sum'].forEach((s, i) => setTimeout(() => { const n = el.querySelector(s); if (n) n.hidden = false }, 900 + i * 500))
      }
      if (room.currentOn) show()
      on.onclick = () => {
        room.currentOn = !room.currentOn
        room.current(room.currentOn)
        if (room.currentOn) { show(); say('Видишь? Моя лампочка ярче всех!') }
        else on.textContent = 'Включить ток'
      }
    },
  },
]
