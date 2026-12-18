import { cats, nameLimit, type Cat } from '../config/cats'

const key = 'meowventure.cats.v1'
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : undefined

export function nameCharacters(text: string) {
  const characters: string[] = []
  for (const part of segmenter ? segmenter.segment(text) : text) {
    characters.push(typeof part === 'string' ? part : part.segment)
    if (characters.length === nameLimit) break
  }
  return characters
}

function normalizeName(value: string) {
  return nameCharacters(value.trim()).join('').trimEnd()
}

type Names = Partial<Record<Cat['id'], string>>

export function loadProfile() {
  let selected: Cat = cats[0]
  const names: Names = {}
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    selected = cats.find(cat => cat.id === saved?.selected) ?? cats[0]
    for (const { id } of cats) {
      const value = saved?.names?.[id]
      if (typeof value === 'string') names[id] = normalizeName(value)
    }
  } catch { /* A new profile also works without browser storage. */ }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ selected: selected.id, names }))
    } catch { /* Keep the current choices in memory for this session. */ }
  }

  return {
    get selected() { return selected },
    get name() { return names[selected.id] || '' },
    select(cat: Cat) {
      selected = cat
      save()
    },
    rename(value: string) {
      names[selected.id] = normalizeName(value)
      save()
    },
  }
}
