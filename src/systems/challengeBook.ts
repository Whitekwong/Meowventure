import { compare } from './challenge'
import { total, validIdentity, validRace, validTicket, type Identity, type Race, type Ticket } from './tournament'

type Match = { mine: Ticket; friend: Ticket; date: number }
type Duel = { mine: Identity; friend: Identity; wins: number; losses: number; draws: number }
type Book = { history: Match[]; sent: Ticket[]; resume?: Race; duels: Duel[]; seen: string[] }
const key = 'meowventure.challenges.v2'
const limit = 50

function same(a: Identity, b: Identity) {
  return a.cat === b.cat && a.name === b.name
}

function tally(duels: Duel[], a: Ticket, b: Ticket) {
  const mine = a.by, friend = b.by
  if (!mine || !friend) return
  const index = duels.findIndex(d => same(d.mine, mine) && same(d.friend, friend))
  const duel = index >= 0 ? duels.splice(index, 1)[0]! : { mine, friend, wins: 0, losses: 0, draws: 0 }
  const diff = compare(total(a.scores), total(b.scores))
  duel[diff > 0 ? 'wins' : diff < 0 ? 'losses' : 'draws']++
  duels.unshift(duel)
}

const matchKey = (mine: Ticket, friend: Ticket) => mine.id + '.' + friend.id

function load(): Book {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    const book: Book = {
      duels: [],
      seen: [],
      resume: validRace(data?.resume) ? data.resume : undefined,
      history: Array.isArray(data?.history) ? data.history.filter((m: Match) =>
        m && validTicket(m.mine) && validTicket(m.friend) && m.mine.mode === m.friend.mode &&
        Number.isSafeInteger(m.date) && m.date > 0 && m.date < 8.64e15).slice(0, limit) : [],
      sent: Array.isArray(data?.sent) ? data.sent.filter(validTicket).slice(0, limit) : [],
    }
    if (Array.isArray(data?.duels) && Array.isArray(data.seen)) {
      book.duels = data.duels.filter((d: Duel) => d && validIdentity(d.mine) && validIdentity(d.friend) &&
        [d.wins, d.losses, d.draws].every(n => Number.isSafeInteger(n) && n >= 0))
      book.seen = data.seen.filter((s: unknown) => typeof s === 'string' && s.length <= 65)
    } else {
      for (const { mine, friend } of [...book.history].reverse()) tally(book.duels, mine, friend)
    }
    return book
  } catch { return { history: [], sent: [], duels: [], seen: [] } }
}

export function createBook() {
  const data = load()
  const seen = new Set(data.seen)
  for (const { mine, friend } of data.history) seen.add(matchKey(mine, friend))
  let persistent = true
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(data))
      persistent = true
    } catch { persistent = false }
  }
  function record(mine: Ticket, friend: Ticket) {
    const key = matchKey(mine, friend)
    if (mine.mode !== friend.mode || mine.id === friend.id || seen.has(key)) return
    seen.add(key)
    data.seen = [...seen]
    tally(data.duels, mine, friend)
    data.history.unshift({ mine, friend, date: Date.now() })
    data.history.length = Math.min(limit, data.history.length)
    save()
  }
  return {
    get resume() { return data.resume },
    get persistent() { return persistent },
    get history() { return data.history },
    get duels() { return data.duels },
    get sent() { return data.sent },
    duel({ mine, friend }: Match) {
      return data.duels.find(d => mine.by && friend.by && same(d.mine, mine.by) && same(d.friend, friend.by))
    },
    get wins() { return data.history.filter(m => compare(total(m.mine.scores), total(m.friend.scores)) > 0).length },
    checkpoint(race?: Race) {
      data.resume = race
      save()
    },
    remember(t: Ticket) {
      data.sent = [t, ...data.sent.filter(old => old.id !== t.id)].slice(0, limit)
      save()
    },
    receive(friend: Ticket) {
      const mine = data.sent.find(t => t.id === friend.reply && t.mode === friend.mode)
      if (mine && !data.sent.some(t => t.id === friend.id)) {
        record(mine, friend)
        return mine
      }
    },
    record,
  }
}

export const book = createBook()
