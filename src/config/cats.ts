// Rows of characters/cat-parts.svg. Each row has a body, tail, paw and portrait.
export const cats = [
  { id: 'orange', label: '橘猫', row: 0, arm: 0xf69538, paw: 0xfff3d8 },
  { id: 'british', label: '英短蓝猫', row: 1, arm: 0x8193ac, paw: 0xa8bcd1 },
  { id: 'siamese', label: '暹罗猫', row: 2, arm: 0xd9b797, paw: 0x68433d },
  { id: 'ragdoll', label: '布偶猫', row: 3, arm: 0xe4d5c9, paw: 0xfffaf0 },
] as const

export type Cat = typeof cats[number]
export const nameLimit = 8
