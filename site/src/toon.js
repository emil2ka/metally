import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const INK = '#2B2140'

// мультяшный свет: 4 ступени вместо плавного перехода
export const GRAD = new THREE.DataTexture(new Uint8Array([105, 170, 230, 255]), 4, 1, THREE.RedFormat)
GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter
GRAD.generateMipmaps = false
GRAD.needsUpdate = true

const toons = new Map()
export function toon(color, extra) {
  const key = color + (extra ? JSON.stringify(extra) : '')
  if (!toons.has(key)) toons.set(key, new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...extra }))
  return toons.get(key)
}

// металл в мультике: нарисованная сфера с полосами света и бликом (matcap)
export function matcapTex(hex, { spec = 1 } = {}) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  const col = new THREE.Color(hex)
  const sh = (k) => '#' + col.clone().multiplyScalar(k).getHexString()
  const circ = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
  circ(128, 128, 128, sh(0.52))
  circ(118, 114, 112, sh(0.8))
  circ(104, 94, 80, sh(1.0))
  circ(92, 80, 46, '#' + col.clone().lerp(new THREE.Color('#ffffff'), 0.45).getHexString())
  g.fillStyle = `rgba(255,255,255,${spec})`
  g.beginPath(); g.ellipse(76, 62, 24, 13, -0.6, 0, 7); g.fill()
  g.fillStyle = `rgba(255,255,255,${0.55 * spec})`
  g.beginPath(); g.ellipse(190, 196, 16, 7, -0.75, 0, 7); g.fill()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const metals = new Map()
export function metal(hex, opts) {
  const key = hex + (opts ? JSON.stringify(opts) : '')
  if (!metals.has(key)) metals.set(key, new THREE.MeshMatcapMaterial({ matcap: matcapTex(hex, opts) }))
  return metals.get(key)
}

// контур: та же геометрия, раздутая по нормалям, рисуется изнанкой
const lines = new Map()
export function outlineMat(w = 0.035) {
  const k = w.toFixed(4)
  if (lines.has(k)) return lines.get(k)
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * ' + k + ';')
  }
  m.customProgramCacheKey = () => 'ink' + k
  lines.set(k, m)
  return m
}

// меш с контуром; mat — материал или цвет для тун-материала
export function mesh(geo, mat, { ol = 0.035, cast = false, receive = false } = {}) {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? toon(mat) : mat)
  m.castShadow = cast
  m.receiveShadow = receive
  if (ol > 0) {
    const o = new THREE.Mesh(geo, outlineMat(ol))
    o.raycast = () => {}
    o.castShadow = false
    m.add(o)
  }
  return m
}

export const rbox = (w, h, d, r = 0.12) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const lerp = (a, b, k) => a + (b - a) * k
export const ss = (k) => k * k * (3 - 2 * k)
export const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
// smootherstep: разгон и торможение без рывков
export const smooth = (k) => k * k * k * (k * (k * 6 - 15) + 10)
export const outBack = (k) => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2)

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// плоская табличка с текстом (наклейка)
export function plate(w, h, tex, { opacity = 1 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false }))
  m.raycast = () => {}
  return m
}

// простые твины: tween(длительность, k => ..., easing) → промис
const tweens = new Set()
// ?fast в адресе ускоряет все переходы (для быстрой проверки)
const SPEED = new URLSearchParams(location.search).has('fast') ? 0.02 : 1
export function tween(dur, fn, ease = inOut) {
  return new Promise((res) => tweens.add({ t: 0, dur: dur * SPEED, fn, ease, res }))
}
export const wait = (s) => tween(s, () => {})
export function stepTweens(dt) {
  for (const tw of tweens) {
    tw.t = Math.min(tw.dur, tw.t + dt)
    tw.fn(tw.ease(tw.t / tw.dur))
    if (tw.t >= tw.dur) { tweens.delete(tw); tw.res() }
  }
}

export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
