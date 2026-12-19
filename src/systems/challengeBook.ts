import { compare } from './challenge'
import { total, validRace, validTicket, type Race, type Ticket } from './tournament'

type Match = { mine: Ticket; friend: Ticket; date: number }
type Book = { history: Match[]; sent: Ticket[]; resume?: Race }
const key = 'meowventure.challenges.v2'
const limit = 50

function load(): Book {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    return {
      resume: validRace(data?.resume) ? data.resume : undefined,
      history: Array.isArray(data?.history) ? data.history.filter((m: Match) =>
        m && validTicket(m.mine) && validTicket(m.friend) && m.mine.mode === m.friend.mode &&
        Number.isSafeInteger(m.date) && m.date > 0 && m.date < 8.64e15).slice(0, limit) : [],
      sent: Array.isArray(data?.sent) ? data.sent.filter(validTicket).slice(0, limit) : [],
    }
  } catch { return { history: [], sent: [] } }
}

export function createBook() {
  const data = load()
  let persistent = true
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(data))
      persistent = true
    } catch { persistent = false }
  }
  function record(mine: Ticket, friend: Ticket) {
    if (mine.mode !== friend.mode || data.history.some(m => m.mine.id === mine.id && m.friend.id === friend.id)) return
    data.history.unshift({ mine, friend, date: Date.now() })
    data.history.length = Math.min(limit, data.history.length)
    save()
  }
  return {
    get resume() { return data.resume },
    get persistent() { return persistent },
    get history() { return data.history },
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
