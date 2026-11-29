// таблица Менделеева: символы, русские названия, место в длинной таблице, семейства
export const SYM = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ')

export const NAMES = 'Водород Гелий Литий Бериллий Бор Углерод Азот Кислород Фтор Неон Натрий Магний Алюминий Кремний Фосфор Сера Хлор Аргон Калий Кальций Скандий Титан Ванадий Хром Марганец Железо Кобальт Никель Медь Цинк Галлий Германий Мышьяк Селен Бром Криптон Рубидий Стронций Иттрий Цирконий Ниобий Молибден Технеций Рутений Родий Палладий Серебро Кадмий Индий Олово Сурьма Теллур Иод Ксенон Цезий Барий Лантан Церий Празеодим Неодим Прометий Самарий Европий Гадолиний Тербий Диспрозий Гольмий Эрбий Тулий Иттербий Лютеций Гафний Тантал Вольфрам Рений Осмий Иридий Платина Золото Ртуть Таллий Свинец Висмут Полоний Астат Радон Франций Радий Актиний Торий Протактиний Уран Нептуний Плутоний Америций Кюрий Берклий Калифорний Эйнштейний Фермий Менделевий Нобелий Лоуренсий Резерфордий Дубний Сиборгий Борий Хассий Мейтнерий Дармштадтий Рентгений Коперниций Нихоний Флеровий Московий Ливерморий Теннессин Оганесон'.split(' ')

const set = (s) => new Set(s.split(' '))
// неметаллы; по уроку всё ниже диагонали B — At считается металлами (и Ge, Sb, Po тоже)
const NONMET = set('H He C N O F Ne P S Cl Ar Se Br Kr I Xe Rn Ts Og')
export const EDGE = set('B Si As Te At')
const ALK = set('Li Na K Rb Cs Fr')
const AE = set('Be Mg Ca Sr Ba Ra')
const POST = set('Al Ga In Sn Tl Pb Bi Nh Fl Mc Lv Ge Sb Po')

export const FAMILIES = {
  alk: { name: 'щелочные', color: '#FF9EBB' },
  ae: { name: 'IIA группа', color: '#FFC98A' },
  tr: { name: 'переходные', color: '#9CC3F2' },
  post: { name: 'другие металлы', color: '#BBA8F5' },
  lan: { name: 'лантаноиды', color: '#8EDDC2' },
  act: { name: 'актиноиды', color: '#B5E39A' },
  non: { name: 'неметаллы', color: '#FFF3E0' },
  edge: { name: 'граница B — At', color: '#FF6B3D' },
}
// настоящий цвет металла важнее цвета семейства
export const TRUE_COLOR = { Au: '#FFC83D', Cu: '#F08A4B', Cs: '#F3D27A', Os: '#9FB3E0', Bi: '#E7A6C8' }

export function cell(z) {
  if (z === 1) return [1, 1]
  if (z === 2) return [18, 1]
  if (z <= 4) return [z - 2, 2]
  if (z <= 10) return [z + 8, 2]
  if (z <= 12) return [z - 10, 3]
  if (z <= 18) return [z, 3]
  if (z <= 36) return [z - 18, 4]
  if (z <= 54) return [z - 36, 5]
  if (z <= 56) return [z - 54, 6]
  if (z <= 71) return [z - 57 + 3, 9]
  if (z <= 86) return [z - 68, 6]
  if (z <= 88) return [z - 86, 7]
  if (z <= 103) return [z - 89 + 3, 10]
  return [z - 100, 7]
}

export const ELEMENTS = SYM.map((s, i) => {
  const z = i + 1
  const [col, row] = cell(z)
  const fam = EDGE.has(s) ? 'edge' : NONMET.has(s) ? 'non'
    : ALK.has(s) ? 'alk' : AE.has(s) ? 'ae' : POST.has(s) ? 'post'
      : z >= 57 && z <= 71 ? 'lan' : z >= 89 && z <= 103 ? 'act' : 'tr'
  return { s, z, name: NAMES[i], col, row, fam, metal: fam !== 'non' && fam !== 'edge' }
})
