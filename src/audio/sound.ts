/**
 * 🔔 소리 — 파일 없이 Web Audio로 직접 만들어요.
 * - 배경음: 오르골 소리로 느긋하게 흐르는 "징글벨"(1857, 저작권 만료) + 포근한 베이스
 * - 효과음: 발소리, 줍기, 계산, 물 따르기, 보글보글, 반짝, 단추 톡 …
 * 소리 켜기/끄기는 브라우저에 기억해 둬요.
 */

const MUTE_KEY = 'ukiki-muted'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let sfxBus: GainNode | null = null
let musicBus: GainNode | null = null
let noiseBuf: AudioBuffer | null = null

let muted = (() => {
  try {
    return localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
})()
const listeners = new Set<() => void>()

export const isMuted = () => muted
export function subscribeMute(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
export function setMuted(m: boolean) {
  muted = m
  try {
    localStorage.setItem(MUTE_KEY, m ? '1' : '0')
  } catch {
    /* 기억 못 해도 괜찮아요 */
  }
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.08)
  listeners.forEach((l) => l())
}

/** 첫 클릭·키 입력 때 소리 장치를 깨워요 (브라우저 규칙) */
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 1
    master.connect(ctx.destination)
    sfxBus = ctx.createGain()
    sfxBus.gain.value = 0.55
    sfxBus.connect(master)
    musicBus = ctx.createGain()
    musicBus.gain.value = 0.0
    musicBus.connect(master)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') void ctx.resume()
}

if (typeof window !== 'undefined') {
  const wake = () => unlockAudio()
  window.addEventListener('pointerdown', wake, { capture: true })
  window.addEventListener('keydown', wake, { capture: true })
}

const ready = () => !!ctx && ctx.state === 'running' && !muted

// ── 작은 악기들 ──

/** 오르골/종 같은 소리 한 음 */
function bell(freq: number, at: number, dur = 0.6, vol = 0.18, bus = sfxBus, type: OscillatorType = 'sine') {
  if (!ctx || !bus) return
  const o = ctx.createOscillator()
  const o2 = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.value = freq
  o2.type = 'sine'
  o2.frequency.value = freq * 2.01 // 살짝 반짝이는 배음
  const g2 = ctx.createGain()
  g2.gain.value = 0.25
  o.connect(g)
  o2.connect(g2).connect(g)
  g.connect(bus)
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(vol, at + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0005, at + dur)
  o.start(at)
  o2.start(at)
  o.stop(at + dur + 0.05)
  o2.stop(at + dur + 0.05)
}

/** 걸러 낸 잡음 한 번 (발소리·물소리 재료) */
function noise(at: number, dur: number, vol: number, freq: number, q = 1, type: BiquadFilterType = 'lowpass') {
  if (!ctx || !sfxBus || !noiseBuf) return
  const src = ctx.createBufferSource()
  src.buffer = noiseBuf
  src.playbackRate.value = 0.6 + Math.random() * 0.8
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(vol, at + Math.min(0.02, dur * 0.3))
  g.gain.exponentialRampToValueAtTime(0.0005, at + dur)
  src.connect(f).connect(g).connect(sfxBus)
  src.start(at, Math.random() * 0.5)
  src.stop(at + dur + 0.05)
}

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12)

// ── 효과음 ──

export const sfx = {
  /** 뽀득 (눈) / 톡 (마루) */
  step(snow: boolean) {
    if (!ready()) return
    const t = ctx!.currentTime
    if (snow) noise(t, 0.11, 0.22, 900 + Math.random() * 500, 0.8)
    else noise(t, 0.06, 0.12, 380 + Math.random() * 120, 1.5)
  },
  /** 줍기: 퐁-퐁 위로 */
  pickup() {
    if (!ready()) return
    const t = ctx!.currentTime
    bell(NOTE(76), t, 0.25, 0.16)
    bell(NOTE(83), t + 0.08, 0.4, 0.16)
  },
  /** 계산: 짤랑 */
  coin() {
    if (!ready()) return
    const t = ctx!.currentTime
    bell(NOTE(88), t, 0.18, 0.12, sfxBus, 'triangle')
    bell(NOTE(93), t + 0.07, 0.5, 0.14, sfxBus, 'triangle')
  },
  /** 반짝반짝: 위로 굴러가는 종소리 */
  sparkle() {
    if (!ready()) return
    const t = ctx!.currentTime
    ;[84, 88, 91, 96, 100].forEach((n, i) => bell(NOTE(n), t + i * 0.06, 0.5, 0.08))
  },
  /** 완성!: 짧은 빰빠밤 */
  success() {
    if (!ready()) return
    const t = ctx!.currentTime
    ;[72, 76, 79].forEach((n, i) => bell(NOTE(n), t + i * 0.1, 0.5, 0.14))
    bell(NOTE(84), t + 0.32, 1.1, 0.16)
    bell(NOTE(76), t + 0.32, 1.1, 0.08)
  },
  /** 단추 톡 */
  click() {
    if (!ready()) return
    const t = ctx!.currentTime
    bell(NOTE(81), t, 0.09, 0.07)
  },
  /** 말풍선 뿅 */
  pop() {
    if (!ready()) return
    const t = ctx!.currentTime
    if (!ctx || !sfxBus) return
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(420, t)
    o.frequency.exponentialRampToValueAtTime(880, t + 0.09)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.12, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.16)
    o.connect(g).connect(sfxBus)
    o.start(t)
    o.stop(t + 0.2)
  },
  /** 보글: 작은 거품 하나 */
  bubble() {
    if (!ready() || !ctx || !sfxBus) return
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    const f0 = 300 + Math.random() * 500
    o.frequency.setValueAtTime(f0, t)
    o.frequency.exponentialRampToValueAtTime(f0 * 1.8, t + 0.05)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.06, t + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.06)
    o.connect(g).connect(sfxBus)
    o.start(t)
    o.stop(t + 0.08)
  },
  /** 딩-동 (현관 초인종) */
  doorbell() {
    if (!ready()) return
    const t = ctx!.currentTime
    bell(NOTE(76), t, 1.2, 0.2)
    bell(NOTE(72), t + 0.45, 1.6, 0.2)
  },
  /** 쿵 (눈덩이 내려놓기 등) */
  thump() {
    if (!ready()) return
    noise(ctx!.currentTime, 0.18, 0.3, 220, 0.7)
  },
}

// ── 물 따르기: 누르는 동안 계속 쪼르르 ──
let pourSrc: AudioBufferSourceNode | null = null
let pourGain: GainNode | null = null
export function setPouring(on: boolean) {
  if (!ctx || !sfxBus || !noiseBuf) return
  if (on && !pourSrc && !muted) {
    pourSrc = ctx.createBufferSource()
    pourSrc.buffer = noiseBuf
    pourSrc.loop = true
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 1400
    f.Q.value = 0.9
    // 물줄기가 출렁이는 느낌
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.frequency.value = 7
    lfoGain.gain.value = 500
    lfo.connect(lfoGain).connect(f.frequency)
    lfo.start()
    pourGain = ctx.createGain()
    pourGain.gain.setValueAtTime(0, ctx.currentTime)
    pourGain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.08)
    pourSrc.connect(f).connect(pourGain).connect(sfxBus)
    pourSrc.start()
    pourSrc.onended = () => lfo.stop()
  } else if (!on && pourSrc && pourGain) {
    const s = pourSrc
    pourGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05)
    s.stop(ctx.currentTime + 0.3)
    pourSrc = null
    pourGain = null
  }
}

// ── 🎵 배경음: 오르골 징글벨 ──
// [MIDI 음, 박자] — 느긋하게 (한 박 = 0.42초)
const MELODY: [number, number][] = [
  [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2],
  [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4],
  [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5],
  [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2],
  [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2],
  [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4],
  [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5],
  [79, 1], [79, 1], [77, 1], [74, 1], [72, 4],
  [0, 4], // 쉼
]
// 마디마다 베이스 (4박씩): C C F C / C C G C …
const BASS = [48, 48, 53, 48, 48, 55, 48, 48, 48, 48, 53, 48, 48, 55, 48, 48, 48]
const BEAT = 0.42
let musicOn = false
let nextAt = 0
let mi = 0
let beatPos = 0
let timer: number | null = null

function schedule() {
  if (!ctx || !musicBus) return
  while (nextAt < ctx.currentTime + 0.6) {
    const [n, b] = MELODY[mi]
    if (n > 0) bell(NOTE(n), nextAt, Math.max(0.5, b * BEAT * 1.4), 0.09, musicBus, 'triangle')
    // 마디 첫 박에 포근한 베이스
    if (Math.abs(beatPos % 4) < 1e-6) {
      const bn = BASS[Math.floor(beatPos / 4) % BASS.length]
      bell(NOTE(bn), nextAt, BEAT * 3.6, 0.07, musicBus, 'sine')
      bell(NOTE(bn + 7), nextAt + BEAT * 2, BEAT * 1.8, 0.04, musicBus, 'sine')
    }
    nextAt += b * BEAT
    beatPos += b
    mi = (mi + 1) % MELODY.length
    if (mi === 0) beatPos = 0
  }
}

export function startMusic() {
  unlockAudio()
  if (!ctx || !musicBus || musicOn) return
  musicOn = true
  musicBus.gain.setTargetAtTime(0.5, ctx.currentTime, 1.2)
  nextAt = ctx.currentTime + 0.3
  mi = 0
  beatPos = 0
  timer = window.setInterval(schedule, 200)
}

export function stopMusic() {
  if (!ctx || !musicBus || !musicOn) return
  musicOn = false
  musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.6)
  if (timer !== null) window.clearInterval(timer)
  timer = null
}
