// Rows of characters/cat-parts.svg. Each row has a body, tail, paw and portrait.
// The first choice is the default when there is no saved selection.
export const cats = [
  { id: 'exotic', label: '加菲猫', row: 4, arm: 0xd99a68, paw: 0xfff9ee },
  { id: 'orange', label: '橘猫', row: 0, arm: 0xf69538, paw: 0xfff3d8 },
  { id: 'british', label: '英短金渐层', row: 1, arm: 0xe9b457, paw: 0xfff4d9 },
  { id: 'siamese', label: '暹罗猫', row: 2, arm: 0xd9b797, paw: 0x68433d },
  { id: 'ragdoll', label: '布偶猫', row: 3, arm: 0xe4d5c9, paw: 0xfffaf0 },
] as const

export type Cat = typeof cats[number]
export const nameLimit = 8
