// The critter template. One row = one animal. No three.js in here, so the script
// validator can read it from Node. critterRig.ts turns a row into a 3D puppet.
//
// To add an animal: copy a row, change the parts, done. It becomes a valid `look`
// in show scripts, in the gallery and in one-line briefs.
//
// Parts:
//   ears   none | point | round | fluffy | long
//   eyes   dot (bead) | big (white + pupil) | pop (frog bumps)
//   face   muzzle | snout | spoon | beak | wide
//   tail   none | long | puff | brush
//   arms   paw | flipper
//   limbs  color (same as body) | dark
//   marks  stripes whiskers patches mask cheeks warts blush teeth spines
export interface Antlers {
  branches: number
  length: number
  spread: number
  color: string
}

export interface Species {
  antlers?: Antlers | null
  eyeSize?: number
  eyeSpacing?: number
  feet?: 'paw' | 'claw' | 'hoof' | 'web'

  /** Default body color, belly/muzzle color and marking color. Scripts can override the first two. */
  color: string
  accent: string
  dark: string
  /** Half width, half height, half depth. */
  body: readonly [number, number, number]
  head: readonly [number, number, number]
  ears: 'none' | 'point' | 'round' | 'fluffy' | 'long'
  /** `dot` is a shiny bead, `big` has a white, `pop` sits on top of the head. */
  eyes: 'dot' | 'big' | 'pop'
  face: 'muzzle' | 'snout' | 'spoon' | 'beak' | 'wide'
  tail: 'none' | 'long' | 'puff' | 'brush'
  arms: 'paw' | 'flipper'
  /** Which color the limbs and ears use. */
  limbs: 'color' | 'dark'
  marks: readonly ('stripes' | 'whiskers' | 'patches' | 'mask' | 'cheeks' | 'warts' | 'blush' | 'teeth' | 'spines')[]
}

const row = <const T extends Record<string, Species>>(table: T) => table

const originals = row({
  cat: {
    color: '#f28c38', accent: '#fff0d8', dark: '#a84f17', body: [0.31, 0.4, 0.27], head: [0.45, 0.38, 0.37],
    ears: 'point', eyes: 'big', face: 'muzzle', tail: 'long', arms: 'paw', limbs: 'color', marks: ['stripes', 'whiskers'],
  },
  bear: {
    color: '#9a5b32', accent: '#e8c08c', dark: '#4a2815', body: [0.42, 0.45, 0.35], head: [0.46, 0.4, 0.38],
    ears: 'round', eyes: 'dot', face: 'snout', tail: 'puff', arms: 'paw', limbs: 'color', marks: [],
  },
  panda: {
    color: '#f7f3ea', accent: '#ffffff', dark: '#2a2a38', body: [0.42, 0.44, 0.35], head: [0.48, 0.4, 0.38],
    ears: 'round', eyes: 'big', face: 'muzzle', tail: 'puff', arms: 'paw', limbs: 'dark', marks: ['patches'],
  },
  koala: {
    color: '#93a1b5', accent: '#eef1f5', dark: '#2d3040', body: [0.35, 0.4, 0.3], head: [0.45, 0.38, 0.36],
    ears: 'fluffy', eyes: 'dot', face: 'spoon', tail: 'none', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  frog: {
    color: '#4fbf4a', accent: '#e6f7a8', dark: '#1f6b34', body: [0.31, 0.36, 0.28], head: [0.47, 0.3, 0.37],
    ears: 'none', eyes: 'pop', face: 'wide', tail: 'none', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  toad: {
    color: '#a98a4b', accent: '#eadcae', dark: '#6b4f28', body: [0.46, 0.38, 0.38], head: [0.53, 0.29, 0.4],
    ears: 'none', eyes: 'pop', face: 'wide', tail: 'none', arms: 'paw', limbs: 'color', marks: ['warts'],
  },
  bunny: {
    color: '#f3e3ea', accent: '#ffffff', dark: '#f59ab5', body: [0.3, 0.38, 0.27], head: [0.4, 0.37, 0.34],
    ears: 'long', eyes: 'dot', face: 'muzzle', tail: 'puff', arms: 'paw', limbs: 'color', marks: ['blush', 'teeth'],
  },
  fox: {
    color: '#e2572b', accent: '#fff4e4', dark: '#3a2028', body: [0.3, 0.41, 0.26], head: [0.43, 0.36, 0.35],
    ears: 'point', eyes: 'big', face: 'snout', tail: 'brush', arms: 'paw', limbs: 'dark', marks: ['cheeks'],
  },
  penguin: {
    color: '#2f4270', accent: '#fbfbff', dark: '#ff9d2e', body: [0.38, 0.47, 0.32], head: [0.39, 0.36, 0.34],
    ears: 'none', eyes: 'dot', face: 'beak', tail: 'none', arms: 'flipper', limbs: 'color', marks: ['mask'],
  },
  duck: {
    color: '#f5d24a', accent: '#fff4c4', dark: '#f08a24', body: [0.34, 0.38, 0.3], head: [0.36, 0.34, 0.33],
    ears: 'none', eyes: 'dot', face: 'beak', tail: 'puff', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  owl: {
    color: '#8a5a32', accent: '#f3e2c0', dark: '#d9892b', body: [0.36, 0.42, 0.32], head: [0.46, 0.42, 0.38],
    ears: 'point', eyes: 'big', face: 'beak', tail: 'none', arms: 'paw', limbs: 'color', marks: ['mask'],
  },
  pig: {
    color: '#f4a0b5', accent: '#ffd5e0', dark: '#d46a86', body: [0.4, 0.4, 0.34], head: [0.42, 0.36, 0.36],
    ears: 'round', eyes: 'dot', face: 'snout', tail: 'puff', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  mouse: {
    color: '#c5b7c8', accent: '#f6eef4', dark: '#f0a0b4', body: [0.26, 0.32, 0.24], head: [0.34, 0.3, 0.3],
    ears: 'round', eyes: 'big', face: 'muzzle', tail: 'long', arms: 'paw', limbs: 'color', marks: ['whiskers', 'blush'],
  },
  raccoon: {
    color: '#8b8f99', accent: '#f2efe8', dark: '#2c2d36', body: [0.33, 0.4, 0.28], head: [0.42, 0.36, 0.35],
    ears: 'point', eyes: 'big', face: 'snout', tail: 'brush', arms: 'paw', limbs: 'dark', marks: ['mask', 'stripes'],
  },
  hedgehog: {
    color: '#c4a07a', accent: '#f0dcc4', dark: '#6a4630', body: [0.36, 0.34, 0.32], head: [0.34, 0.28, 0.3],
    ears: 'round', eyes: 'dot', face: 'snout', tail: 'none', arms: 'paw', limbs: 'color', marks: ['spines', 'blush'],
  },
  seal: {
    color: '#7f93a8', accent: '#eef3f7', dark: '#3d4d60', body: [0.44, 0.34, 0.36], head: [0.4, 0.3, 0.34],
    ears: 'none', eyes: 'big', face: 'snout', tail: 'none', arms: 'flipper', limbs: 'color', marks: ['whiskers', 'blush'],
  },
  otter: {
    color: '#8a5a3a', accent: '#f0d2a8', dark: '#4a2c1c', body: [0.32, 0.4, 0.28], head: [0.38, 0.32, 0.34],
    ears: 'round', eyes: 'dot', face: 'snout', tail: 'long', arms: 'paw', limbs: 'color', marks: ['whiskers', 'cheeks'],
  },
  goat: {
    color: '#d9c4a0', accent: '#f6ead4', dark: '#6a4a32', body: [0.34, 0.4, 0.28], head: [0.4, 0.34, 0.34],
    ears: 'round', eyes: 'dot', face: 'snout', tail: 'puff', arms: 'paw', limbs: 'color', marks: ['whiskers', 'blush'],
  },
  sheep: {
    color: '#f4efe6', accent: '#ffffff', dark: '#c9b8a4', body: [0.42, 0.42, 0.36], head: [0.36, 0.32, 0.32],
    ears: 'fluffy', eyes: 'dot', face: 'muzzle', tail: 'puff', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  cow: {
    color: '#f7f3ea', accent: '#fff8ee', dark: '#2c2a32', body: [0.44, 0.44, 0.36], head: [0.44, 0.36, 0.36],
    ears: 'round', eyes: 'big', face: 'snout', tail: 'long', arms: 'paw', limbs: 'color', marks: ['patches', 'blush'],
  },
  squirrel: {
    color: '#c4783a', accent: '#f3d7b0', dark: '#6a3a1c', body: [0.28, 0.34, 0.25], head: [0.36, 0.32, 0.32],
    ears: 'point', eyes: 'big', face: 'muzzle', tail: 'brush', arms: 'paw', limbs: 'color', marks: ['cheeks', 'blush'],
  },
  chicken: {
    color: '#f6f1e8', accent: '#fff8ee', dark: '#e24a3a', body: [0.34, 0.38, 0.3], head: [0.34, 0.32, 0.32],
    ears: 'none', eyes: 'dot', face: 'beak', tail: 'puff', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  wolf: {
    color: '#7a8494', accent: '#e8edf2', dark: '#2a3038', body: [0.32, 0.42, 0.27], head: [0.42, 0.36, 0.36],
    ears: 'point', eyes: 'big', face: 'snout', tail: 'brush', arms: 'paw', limbs: 'dark', marks: ['cheeks'],
  },
  hamster: {
    color: '#e8b56a', accent: '#fff1d4', dark: '#c47a3a', body: [0.28, 0.32, 0.26], head: [0.36, 0.32, 0.32],
    ears: 'round', eyes: 'big', face: 'muzzle', tail: 'puff', arms: 'paw', limbs: 'color', marks: ['cheeks', 'blush', 'whiskers'],
  },
  deer: {
    antlers: { branches: 2, length: 1.17, spread: 0.39, color: '#e0bd86' },
    color: '#c48a52', accent: '#f0d8b0', dark: '#6a4024', body: [0.3, 0.42, 0.26], head: [0.38, 0.34, 0.34],
    ears: 'point', eyes: 'big', face: 'snout', tail: 'puff', arms: 'paw', limbs: 'color', marks: ['stripes', 'blush'],
  },
  parrot: {
    color: '#3cb86a', accent: '#ffe14d', dark: '#e24a3a', body: [0.32, 0.4, 0.28], head: [0.36, 0.34, 0.33],
    ears: 'none', eyes: 'big', face: 'beak', tail: 'brush', arms: 'paw', limbs: 'color', marks: ['cheeks'],
  },
  turtle: {
    color: '#5aaa4a', accent: '#d4e88a', dark: '#2f6a32', body: [0.4, 0.32, 0.36], head: [0.34, 0.28, 0.32],
    ears: 'none', eyes: 'dot', face: 'wide', tail: 'none', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  lion: {
    color: '#f2b54a', accent: '#fff0d0', dark: '#b5561f', body: [0.36, 0.42, 0.3], head: [0.42, 0.37, 0.36],
    ears: 'round', eyes: 'big', face: 'snout', tail: 'long', arms: 'paw', limbs: 'color', marks: ['whiskers'],
  },
  gator: {
    color: '#5f9a48', accent: '#e8e6a0', dark: '#2f5f38', body: [0.42, 0.42, 0.34], head: [0.4, 0.29, 0.35],
    ears: 'none', eyes: 'pop', face: 'snout', tail: 'none', arms: 'paw', limbs: 'color', marks: [],
  },
  donkey: {
    color: '#8f8a9c', accent: '#f1e9e2', dark: '#463f55', body: [0.35, 0.41, 0.29], head: [0.38, 0.38, 0.34],
    ears: 'long', eyes: 'big', face: 'snout', tail: 'long', arms: 'paw', limbs: 'color', marks: ['teeth'],
  },
  elephant: {
    color: '#8fa6c8', accent: '#dfe8f4', dark: '#e79ab0', body: [0.46, 0.44, 0.37], head: [0.42, 0.38, 0.36],
    ears: 'none', eyes: 'dot', face: 'muzzle', tail: 'none', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  // Tier A (pure SPECIES rows)
  capybara: {
    color: '#9e7248', accent: '#dfc19a', dark: '#4e331f', body: [0.46, 0.39, 0.38], head: [0.46, 0.34, 0.4],
    ears: 'round', eyes: 'dot', face: 'snout', tail: 'none', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  redpanda: {
    color: '#d95826', accent: '#fff2dc', dark: '#38201e', body: [0.33, 0.4, 0.28], head: [0.44, 0.36, 0.36],
    ears: 'point', eyes: 'big', face: 'muzzle', tail: 'brush', arms: 'paw', limbs: 'dark', marks: ['cheeks', 'stripes'],
  },
  opossum: {
    color: '#b8b2bd', accent: '#f7f2ec', dark: '#383040', body: [0.33, 0.37, 0.28], head: [0.4, 0.33, 0.36],
    ears: 'round', eyes: 'dot', face: 'snout', tail: 'long', arms: 'paw', limbs: 'dark', marks: ['mask', 'whiskers', 'teeth'],
  },
  skunk: {
    color: '#2d2d3a', accent: '#faf7f0', dark: '#ede8dc', body: [0.35, 0.39, 0.29], head: [0.41, 0.35, 0.35],
    ears: 'round', eyes: 'big', face: 'snout', tail: 'brush', arms: 'paw', limbs: 'color', marks: ['stripes', 'cheeks'],
  },
  badger: {
    color: '#4f5460', accent: '#f5f0e6', dark: '#22242e', body: [0.4, 0.38, 0.34], head: [0.43, 0.34, 0.36],
    ears: 'round', eyes: 'big', face: 'snout', tail: 'puff', arms: 'paw', limbs: 'dark', marks: ['mask', 'patches', 'stripes'],
  },
  sloth: {
    color: '#9b8368', accent: '#f2e6d4', dark: '#4a382c', body: [0.38, 0.42, 0.31], head: [0.44, 0.36, 0.35],
    ears: 'none', eyes: 'dot', face: 'muzzle', tail: 'none', arms: 'paw', limbs: 'color', marks: ['mask', 'patches', 'blush'],
  },
  // Tier B (SPECIES rows + surgical 2-6 part silhouette pop in critterRig.ts)
  axolotl: {
    color: '#ff9ec2', accent: '#ffe0ec', dark: '#e03e70', body: [0.32, 0.37, 0.27], head: [0.43, 0.34, 0.35],
    ears: 'none', eyes: 'dot', face: 'wide', tail: 'long', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  bat: {
    color: '#4e3c72', accent: '#c9b8ea', dark: '#231838', body: [0.3, 0.36, 0.25], head: [0.4, 0.35, 0.33],
    ears: 'point', eyes: 'big', face: 'muzzle', tail: 'none', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  crab: {
    color: '#e84838', accent: '#ffd8b0', dark: '#9e1f1c', body: [0.44, 0.32, 0.34], head: [0.44, 0.28, 0.34],
    ears: 'none', eyes: 'pop', face: 'wide', tail: 'none', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  beaver: {
    color: '#7a4b2a', accent: '#e6c89c', dark: '#3b2416', body: [0.4, 0.4, 0.34], head: [0.42, 0.35, 0.35],
    ears: 'round', eyes: 'dot', face: 'muzzle', tail: 'none', arms: 'paw', limbs: 'color', marks: ['teeth', 'cheeks'],
  },
  hippo: {
    color: '#8f7fa8', accent: '#e2d8ee', dark: '#4e3f68', body: [0.46, 0.42, 0.38], head: [0.46, 0.36, 0.38],
    ears: 'round', eyes: 'dot', face: 'snout', tail: 'puff', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  giraffe: {
    color: '#f2c14e', accent: '#fff4d2', dark: '#8c4c22', body: [0.32, 0.45, 0.28], head: [0.37, 0.36, 0.34],
    ears: 'round', eyes: 'big', face: 'snout', tail: 'long', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  flamingo: {
    color: '#ff6d9f', accent: '#ffd8e6', dark: '#231c2a', body: [0.3, 0.42, 0.27], head: [0.35, 0.34, 0.32],
    ears: 'none', eyes: 'big', face: 'beak', tail: 'puff', arms: 'flipper', limbs: 'color', marks: ['blush'],
  },
  pigeon: {
    color: '#8896ab', accent: '#d8e0ea', dark: '#2f3646', body: [0.38, 0.41, 0.32], head: [0.34, 0.32, 0.31],
    ears: 'none', eyes: 'dot', face: 'beak', tail: 'puff', arms: 'flipper', limbs: 'color', marks: ['blush'],
  },
  crow: {
    color: '#282838', accent: '#4a4864', dark: '#6c6f82', body: [0.34, 0.4, 0.29], head: [0.37, 0.34, 0.33],
    ears: 'none', eyes: 'big', face: 'beak', tail: 'none', arms: 'flipper', limbs: 'color', marks: [],
  },
  moose: {
    color: '#6b4228', accent: '#cfa880', dark: '#382014', body: [0.43, 0.44, 0.35], head: [0.42, 0.37, 0.37],
    ears: 'round', eyes: 'dot', face: 'snout', tail: 'puff', arms: 'paw', limbs: 'color', marks: [],
  },
  shark: {
    color: '#4e84a8', accent: '#f0f7fc', dark: '#284a66', body: [0.38, 0.42, 0.33], head: [0.44, 0.34, 0.37],
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', arms: 'flipper', limbs: 'color', marks: [],
  },
  dragon: {
    color: '#34a862', accent: '#ffd966', dark: '#d93848', body: [0.36, 0.42, 0.3], head: [0.41, 0.35, 0.36],
    ears: 'none', eyes: 'big', face: 'snout', tail: 'long', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  ghost: {
    color: '#eef2ff', accent: '#dce4ff', dark: '#8898e0', body: [0.38, 0.42, 0.34], head: [0.42, 0.38, 0.36],
    ears: 'none', eyes: 'dot', face: 'wide', tail: 'none', arms: 'flipper', limbs: 'color', marks: ['blush'],
  },
  octopus: {
    color: '#884cc8', accent: '#e2ccff', dark: '#4a2078', body: [0.36, 0.34, 0.33], head: [0.48, 0.42, 0.41],
    ears: 'none', eyes: 'big', face: 'muzzle', tail: 'none', arms: 'flipper', limbs: 'color', marks: ['blush'],
  },
  dino: {
    color: '#48b878', accent: '#f4e8a8', dark: '#f27428', body: [0.42, 0.42, 0.36], head: [0.43, 0.34, 0.38],
    ears: 'none', eyes: 'big', face: 'snout', tail: 'none', arms: 'paw', limbs: 'color', marks: [],
  },
  alpaca: {
    color: '#f6f0e4', accent: '#ffffff', dark: '#6e5042', body: [0.35, 0.44, 0.31], head: [0.37, 0.36, 0.33],
    ears: 'point', eyes: 'dot', face: 'muzzle', tail: 'puff', arms: 'paw', limbs: 'dark', marks: ['blush'],
  },
  // Winter / Christmas (silhouette extras in critterRig.ts)
  reindeer: {
    antlers: { branches: 3, length: 1.4, spread: 0.95, color: '#c9ab78' },
    color: '#8a5a3a', accent: '#f2e2c8', dark: '#4a2e1e', body: [0.33, 0.43, 0.28], head: [0.38, 0.34, 0.34],
    ears: 'point', eyes: 'big', face: 'snout', tail: 'puff', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  snowman: {
    color: '#f4f8ff', accent: '#ffffff', dark: '#2a2430', body: [0.4, 0.4, 0.38], head: [0.36, 0.34, 0.34],
    ears: 'none', eyes: 'dot', face: 'muzzle', tail: 'none', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  gingerbread: {
    color: '#c2773a', accent: '#cf8648', dark: '#fffaf2', body: [0.36, 0.41, 0.22], head: [0.4, 0.36, 0.24],
    ears: 'none', eyes: 'dot', face: 'muzzle', tail: 'none', arms: 'paw', limbs: 'color', marks: ['blush'],
  },
  yeti: {
    color: '#eef4fa', accent: '#8fb8e0', dark: '#4a6a9c', body: [0.48, 0.48, 0.4], head: [0.44, 0.38, 0.38],
    ears: 'none', eyes: 'big', face: 'snout', tail: 'none', arms: 'paw', limbs: 'color', marks: ['mask', 'teeth'],
  },
  elf: {
    color: '#ffd2b0', accent: '#fff0e4', dark: '#2f9a4e', body: [0.28, 0.36, 0.25], head: [0.38, 0.35, 0.33],
    ears: 'point', eyes: 'big', face: 'muzzle', tail: 'none', arms: 'paw', limbs: 'dark', marks: ['blush'],
  },
})

// Inherit proportions from the original cast. Keep the picker, habitats and regulars together.
export const wildlife = row({
  monkey: {
    emoji: '🐒', name: 'Mango', home: 'jungle',
    ...originals.mouse, color: '#b46a38', accent: '#ffe2a3', dark: '#60352c',
    ears: 'none', eyes: 'dot', face: 'muzzle', tail: 'long', marks: ['cheeks'],
  },
  gorilla: {
    emoji: '🦍', name: 'Granite', home: 'jungle',
    ...originals.bear, color: '#554e65', accent: '#b6a6ad', dark: '#282536',
    ears: 'none', eyes: 'big', face: 'snout', tail: 'none', marks: ['mask'],
  },
  orangutan: {
    emoji: '🦧', name: 'Tang', home: 'jungle',
    ...originals.bear, color: '#d45527', accent: '#ffb879', dark: '#763829',
    ears: 'none', eyes: 'big', face: 'muzzle', tail: 'none', marks: ['cheeks'],
  },
  tiger: {
    emoji: '🐯', name: 'Marmalade', home: 'jungle',
    ...originals.cat, color: '#f89423', accent: '#fff1c4', dark: '#372638',
    ears: 'round', eyes: 'big', face: 'muzzle', tail: 'long', marks: ['stripes', 'whiskers'],
  },
  leopard: {
    emoji: '🐆', name: 'Speckle', home: 'jungle',
    ...originals.cat, color: '#efb045', accent: '#fff0bb', dark: '#493128',
    ears: 'round', eyes: 'big', face: 'muzzle', tail: 'long', marks: ['whiskers'],
  },
  horse: {
    emoji: '🐴', name: 'Chestnut', home: 'farm',
    ...originals.donkey, color: '#ad5632', accent: '#ffd5a5', dark: '#482530',
    ears: 'point', eyes: 'big', face: 'snout', tail: 'brush', marks: [], feet: 'hoof',
  },
  unicorn: {
    emoji: '🦄', name: 'Prism', home: 'sky',
    ...originals.donkey, color: '#ffeafa', accent: '#fffbdf', dark: '#9765dc',
    ears: 'point', eyes: 'big', face: 'snout', tail: 'brush', marks: ['blush'], feet: 'hoof',
  },
  zebra: {
    emoji: '🦓', name: 'Barcode', home: 'meadow',
    ...originals.donkey, color: '#f4f0eb', accent: '#fff8e0', dark: '#302e46',
    ears: 'point', eyes: 'big', face: 'snout', tail: 'brush', marks: ['stripes'], feet: 'hoof',
  },
  bison: {
    emoji: '🦬', name: 'Prairie', home: 'meadow',
    ...originals.cow, color: '#895139', accent: '#e5ae70', dark: '#482b32',
    ears: 'fluffy', eyes: 'dot', face: 'snout', tail: 'puff', marks: [], feet: 'hoof',
  },
  ox: {
    emoji: '🐂', name: 'Oats', home: 'farm',
    ...originals.cow, color: '#b36436', accent: '#f8ca83', dark: '#62372a',
    ears: 'round', eyes: 'dot', face: 'snout', tail: 'long', marks: [], feet: 'hoof',
  },
  buffalo: {
    emoji: '🐃', name: 'Delta', home: 'swamp',
    ...originals.cow, color: '#514d60', accent: '#a29891', dark: '#272635',
    ears: 'round', eyes: 'big', face: 'snout', tail: 'long', marks: [], feet: 'hoof',
  },
  boar: {
    emoji: '🐗', name: 'Bristle', home: 'forest',
    ...originals.pig, color: '#895643', accent: '#edb17c', dark: '#452935',
    ears: 'point', eyes: 'big', face: 'snout', tail: 'puff', marks: [], feet: 'hoof',
  },
  ram: {
    emoji: '🐏', name: 'Rollo', home: 'ridge',
    ...originals.sheep, color: '#f6e3bd', accent: '#fff7de', dark: '#986336',
    ears: 'fluffy', eyes: 'big', face: 'snout', tail: 'puff', marks: [], feet: 'hoof',
  },
  camel: {
    emoji: '🐪', name: 'Dune', home: 'desert',
    ...originals.alpaca, color: '#d89a55', accent: '#ffe0a0', dark: '#845027',
    ears: 'round', eyes: 'big', face: 'snout', tail: 'puff', marks: [], feet: 'hoof',
  },
  bactrian: {
    emoji: '🐫', name: 'Oasis', home: 'desert',
    ...originals.alpaca, color: '#b97b42', accent: '#ffdda8', dark: '#67412e',
    ears: 'fluffy', eyes: 'big', face: 'snout', tail: 'puff', marks: [], feet: 'hoof',
  },
  mammoth: {
    emoji: '🦣', name: 'Tundra', home: 'ice',
    ...originals.elephant, color: '#9b5132', accent: '#f6c487', dark: '#59312c',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], feet: 'hoof',
  },
  rhino: {
    emoji: '🦏', name: 'Boulder', home: 'meadow',
    ...originals.hippo, color: '#8b8fae', accent: '#ccd5dc', dark: '#555775',
    ears: 'round', eyes: 'big', face: 'snout', tail: 'puff', marks: [], feet: 'hoof',
  },
  rat: {
    emoji: '🐀', name: 'Noodle', home: 'alley',
    ...originals.mouse, color: '#898092', accent: '#ffe0d5', dark: '#514554',
    ears: 'round', eyes: 'dot', face: 'muzzle', tail: 'long', marks: ['teeth', 'whiskers'],
  },
  polarbear: {
    emoji: '🐻‍❄️', name: 'Floe', home: 'ice',
    ...originals.bear, color: '#f2faff', accent: '#dbeafa', dark: '#384360',
    ears: 'round', eyes: 'dot', face: 'snout', tail: 'puff', marks: ['blush'],
  },
  kangaroo: {
    emoji: '🦘', name: 'Pogo', home: 'canyon',
    ...originals.bunny, color: '#c47a43', accent: '#ffe0ab', dark: '#804726',
    ears: 'long', eyes: 'big', face: 'muzzle', tail: 'long', marks: [],
  },
  turkey: {
    emoji: '🦃', name: 'Gobble', home: 'farm',
    ...originals.chicken, color: '#96523b', accent: '#ffc070', dark: '#e44832',
    ears: 'none', eyes: 'big', face: 'beak', tail: 'none', marks: [], arms: 'flipper',
  },
  rooster: {
    emoji: '🐓', name: 'Reveille', home: 'farm',
    ...originals.chicken, color: '#f5e4b6', accent: '#ffffdd', dark: '#f89828',
    ears: 'none', eyes: 'big', face: 'beak', tail: 'none', marks: [], arms: 'flipper',
  },
  chick: {
    emoji: '🐤', name: 'Sunny', home: 'farm',
    ...originals.duck, color: '#ffda4c', accent: '#fff3bd', dark: '#ff9027',
    ears: 'none', eyes: 'dot', face: 'beak', tail: 'puff', marks: ['blush'], arms: 'flipper', body: [0.24, 0.25, 0.23], head: [0.34, 0.32, 0.31],
  },
  bird: {
    emoji: '🐦', name: 'Chirp', home: 'treehouse',
    ...originals.pigeon, color: '#389dd9', accent: '#bcefff', dark: '#f8ab39',
    ears: 'none', eyes: 'big', face: 'beak', tail: 'puff', marks: [], arms: 'flipper', body: [0.24, 0.25, 0.23], head: [0.34, 0.32, 0.31],
  },
  eagle: {
    emoji: '🦅', name: 'Summit', home: 'ridge',
    ...originals.owl, color: '#fbf4de', accent: '#ffffec', dark: '#f5a528',
    ears: 'none', eyes: 'big', face: 'beak', tail: 'brush', marks: [], arms: 'flipper', body: [0.24, 0.45, 0.23], head: [0.34, 0.31, 0.31],
  },
  swan: {
    emoji: '🦢', name: 'Odette', home: 'pond',
    ...originals.duck, color: '#fffaf1', accent: '#e4e6fc', dark: '#ed7224',
    ears: 'none', eyes: 'big', face: 'beak', tail: 'puff', marks: ['mask'], arms: 'flipper', body: [0.24, 0.45, 0.23], head: [0.34, 0.31, 0.31],
  },
  dodo: {
    emoji: '🦤', name: 'Ditto', home: 'beach',
    ...originals.pigeon, color: '#918eaf', accent: '#eee1cc', dark: '#e89a46',
    ears: 'none', eyes: 'big', face: 'beak', tail: 'puff', marks: ['cheeks'], arms: 'flipper',
  },
  peacock: {
    emoji: '🦚', name: 'Jewel', home: 'meadow',
    ...originals.parrot, color: '#158bcc', accent: '#70e4cf', dark: '#ffb448',
    ears: 'none', eyes: 'big', face: 'beak', tail: 'none', marks: [], arms: 'flipper',
  },
  goose: {
    emoji: '🪿', name: 'Honk', home: 'pond',
    ...originals.duck, color: '#f2ede1', accent: '#fffff1', dark: '#f39025',
    ears: 'none', eyes: 'big', face: 'beak', tail: 'puff', marks: [], arms: 'flipper', body: [0.24, 0.45, 0.23], head: [0.34, 0.31, 0.31],
  },
  phoenix: {
    emoji: '🐦‍🔥', name: 'Cinder', home: 'volcano',
    ...originals.parrot, color: '#f44b27', accent: '#ffd447', dark: '#ff911c',
    ears: 'none', eyes: 'big', face: 'beak', tail: 'brush', marks: [], arms: 'flipper',
  },
  lizard: {
    emoji: '🦎', name: 'Lime', home: 'desert',
    ...originals.frog, color: '#71c945', accent: '#e3f499', dark: '#268764',
    ears: 'none', eyes: 'pop', face: 'wide', tail: 'long', marks: ['stripes'],
  },
  snake: {
    emoji: '🐍', name: 'Hiss', home: 'jungle',
    ...originals.frog, color: '#48b576', accent: '#f8ed88', dark: '#206053',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: ['teeth'], body: [0.24, 0.45, 0.23], head: [0.34, 0.31, 0.31],
  },
  sauropod: {
    emoji: '🦕', name: 'Sprout', home: 'volcano',
    ...originals.dino, color: '#51bbaa', accent: '#ddf28b', dark: '#257584',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'long', marks: ['cheeks'], feet: 'hoof', body: [0.24, 0.45, 0.23], head: [0.34, 0.31, 0.31],
  },
  whale: {
    emoji: '🐋', name: 'Misty', home: 'seabed',
    ...originals.seal, color: '#5376c8', accent: '#d4f5ff', dark: '#2e418f',
    ears: 'none', eyes: 'dot', face: 'wide', tail: 'none', marks: [], arms: 'flipper',
  },
  dolphin: {
    emoji: '🐬', name: 'Skip', home: 'tidepool',
    ...originals.seal, color: '#55bddd', accent: '#deffff', dark: '#3774a2',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: ['blush'], arms: 'flipper',
  },
  orca: {
    emoji: '🫍', name: 'Dominoes', home: 'ice',
    ...originals.seal, color: '#25283b', accent: '#fffaf2', dark: '#131627',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], arms: 'flipper',
  },
  fish: {
    emoji: '🐟', name: 'Finley', home: 'tidepool',
    ...originals.seal, color: '#409dec', accent: '#b9edff', dark: '#1e5eae',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], arms: 'flipper',
  },
  tropicalfish: {
    emoji: '🐠', name: 'Tango', home: 'tidepool',
    ...originals.seal, color: '#ff8c25', accent: '#fff5cd', dark: '#273350',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], arms: 'flipper',
  },
  pufferfish: {
    emoji: '🐡', name: 'Puffin', home: 'tidepool',
    ...originals.frog, color: '#edb03a', accent: '#ffe9a1', dark: '#965237',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'puff', marks: [], arms: 'flipper',
  },
  coral: {
    emoji: '🪸', name: 'Reef', home: 'tidepool',
    ...originals.octopus, color: '#f06c73', accent: '#ffce9c', dark: '#b83957',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: ['blush'], arms: 'flipper',
  },
  jellyfish: {
    emoji: '🪼', name: 'Ripple', home: 'tidepool',
    ...originals.octopus, color: '#aa82ef', accent: '#ffd6fc', dark: '#644fc8',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: ['blush'], arms: 'flipper',
  },
  lobster: {
    emoji: '🦞', name: 'Bisque', home: 'tidepool',
    ...originals.crab, color: '#da4134', accent: '#ffad65', dark: '#97283b',
    ears: 'none', eyes: 'pop', face: 'wide', tail: 'long', marks: [], arms: 'flipper',
  },
  shrimp: {
    emoji: '🦐', name: 'Scampi', home: 'tidepool',
    ...originals.crab, color: '#ff957f', accent: '#ffd6b5', dark: '#db5153',
    ears: 'none', eyes: 'pop', face: 'wide', tail: 'long', marks: ['stripes'], arms: 'flipper',
  },
  squid: {
    emoji: '🦑', name: 'Quill', home: 'seabed',
    ...originals.octopus, color: '#de598d', accent: '#ffbadd', dark: '#9e356a',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], arms: 'flipper',
  },
  oyster: {
    emoji: '🦪', name: 'Pearl', home: 'tidepool',
    ...originals.turtle, color: '#bca6ce', accent: '#ffe7d6', dark: '#675581',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: ['blush'], arms: 'flipper',
  },
  snail: {
    emoji: '🐌', name: 'Spiral', home: 'greenhouse',
    ...originals.frog, color: '#aacc59', accent: '#ffeeab', dark: '#974e2f',
    ears: 'none', eyes: 'pop', face: 'wide', tail: 'none', marks: ['blush'],
  },
  butterfly: {
    emoji: '🦋', name: 'Flutter', home: 'apiary',
    ...originals.bat, color: '#845ddc', accent: '#ffe2fd', dark: '#402263',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: ['blush'], limbs: 'dark',
  },
  monarch: {
    emoji: '🫌', name: 'Marigold', home: 'apiary',
    ...originals.bat, color: '#f88527', accent: '#fff3ce', dark: '#292434',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], limbs: 'dark',
  },
  ant: {
    emoji: '🐜', name: 'Scout', home: 'apiary',
    ...originals.mouse, color: '#b44932', accent: '#ffab78', dark: '#572134',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], body: [0.24, 0.25, 0.23], head: [0.34, 0.32, 0.31], limbs: 'dark',
  },
  bee: {
    emoji: '🐝', name: 'Bumble', home: 'apiary',
    ...originals.hamster, color: '#ffc52e', accent: '#fff0a8', dark: '#392737',
    ears: 'none', eyes: 'dot', face: 'wide', tail: 'none', marks: ['blush'], body: [0.24, 0.25, 0.23], head: [0.34, 0.32, 0.31], limbs: 'dark',
  },
  ladybug: {
    emoji: '🐞', name: 'Polka', home: 'apiary',
    ...originals.hamster, color: '#e63e40', accent: '#ffbdb5', dark: '#282235',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], body: [0.24, 0.25, 0.23], head: [0.34, 0.32, 0.31], limbs: 'dark',
  },
  cricket: {
    emoji: '🦗', name: 'Fiddle', home: 'meadow',
    ...originals.frog, color: '#8cbe49', accent: '#edf49d', dark: '#41652c',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], limbs: 'dark',
  },
  cockroach: {
    emoji: '🪳', name: 'Toast', home: 'alley',
    ...originals.mouse, color: '#98502a', accent: '#e69b52', dark: '#4b2820',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], limbs: 'dark',
  },
  spider: {
    emoji: '🕷️', name: 'Webby', home: 'attic',
    ...originals.hamster, color: '#493863', accent: '#d9b5fc', dark: '#211933',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], limbs: 'dark',
  },
  scorpion: {
    emoji: '🦂', name: 'Pinch', home: 'desert',
    ...originals.crab, color: '#b04c2c', accent: '#ffd46f', dark: '#66273c',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], limbs: 'dark',
  },
  mosquito: {
    emoji: '🦟', name: 'Buzz', home: 'swamp',
    ...originals.mouse, color: '#8787ad', accent: '#d8deff', dark: '#42375a',
    ears: 'none', eyes: 'big', face: 'wide', tail: 'none', marks: [], limbs: 'dark',
  },
  fly: {
    emoji: '🪰', name: 'Zippy', home: 'kitchen',
    ...originals.frog, color: '#398687', accent: '#c4edeb', dark: '#223644',
    ears: 'none', eyes: 'pop', face: 'wide', tail: 'none', marks: [], body: [0.24, 0.25, 0.23], head: [0.34, 0.32, 0.31], limbs: 'dark',
  },
  worm: {
    emoji: '🪱', name: 'Wiggles', home: 'orchard',
    ...originals.frog, color: '#f6949d', accent: '#ffd7ce', dark: '#c45077',
    ears: 'none', eyes: 'dot', face: 'wide', tail: 'none', marks: ['blush'], body: [0.24, 0.45, 0.23], head: [0.34, 0.31, 0.31], limbs: 'dark',
  },
  microbe: {
    emoji: '🦠', name: 'Dotty', home: 'lab',
    ...originals.frog, color: '#83d84a', accent: '#e3ff91', dark: '#398548',
    ears: 'none', eyes: 'dot', face: 'wide', tail: 'none', marks: ['warts'], body: [0.24, 0.25, 0.23], head: [0.34, 0.32, 0.31], limbs: 'dark',
  },
})
export const SPECIES = { ...originals, ...wildlife }
export const wildLooks = Object.keys(wildlife) as (keyof typeof wildlife)[]

export type Critter = keyof typeof SPECIES
export const CRITTERS = Object.keys(SPECIES) as Critter[]
export const isCritter = (look: string): look is Critter => Object.hasOwn(SPECIES, look)

// Costume pieces. They fit every puppet, dogs, bugs and guys included.
export const WEARABLES = ['tophat', 'chefhat', 'partyhat', 'crown', 'bow', 'bowtie', 'scarf', 'shades', 'santahat'] as const
export type Wearable = (typeof WEARABLES)[number]
