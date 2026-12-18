import { computed, signal } from '@preact/signals-core'

export function createTuning(initialBits: number) {
  const speed = signal(1)
  const chaos = signal(0.3)
  const bits = signal(initialBits)

  return {
    speed,
    chaos,
    speedLabel: computed(() => `Speed ${speed.value.toFixed(1)}x`),
    chaosLabel: computed(() => `Chaos ${chaos.value.toFixed(2)}`),
    paletteLabel: computed(() => bits.value === 3 ? 'RGB333' : 'RGB555'),
    levels: computed(() => 2 ** bits.value - 1),
    changeSpeed(direction: 1 | -1) {
      speed.value = Math.max(0.5, Math.min(2, Math.round(speed.value * 10 + direction) / 10))
    },
    changeChaos(direction: 1 | -1) {
      chaos.value = Math.max(0, Math.min(2, chaos.value + direction * 0.25))
    },
    togglePalette() {
      bits.value = bits.value === 3 ? 5 : 3
    },
  }
}

export type ChannelTuning = ReturnType<typeof createTuning>
