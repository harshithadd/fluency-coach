import { Session, VocabEntry } from './types'

const SESSIONS_KEY = 'fluentai_sessions'
const VOCAB_KEY = 'fluentai_vocab'

export function saveSession(session: Session): void {
  if (typeof window === 'undefined') return
  const existing = getSessions()
  const updated = [session, ...existing.filter(s => s.id !== session.id)]
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated.slice(0, 50)))
}

export function getSessions(): Session[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(SESSIONS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function getRecentSessions(limit = 5): Session[] {
  return getSessions().slice(0, limit)
}

export function getStreak(): number {
  const sessions = getSessions()
  if (sessions.length === 0) return 0

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const practiceDays = new Set(
    sessions.map(s => {
      const d = new Date(s.startedAt)
      d.setHours(0, 0, 0, 0)
      return d.getTime()
    })
  )

  let streak = 0
  let current = today.getTime()

  while (practiceDays.has(current)) {
    streak++
    current -= 86400000 // one day in ms
  }

  return streak
}

export function getTotalStats() {
  const sessions = getSessions()
  const totalSessions = sessions.length
  const totalCorrections = sessions.reduce((sum, s) => sum + (s.corrections || 0), 0)
  const totalMessages = sessions.reduce((sum, s) => sum + s.messages.filter(m => m.role === 'user').length, 0)
  return { totalSessions, totalCorrections, totalMessages }
}

export function trackVocab(entry: Omit<VocabEntry, 'seenAt'>): void {
  if (typeof window === 'undefined') return
  const existing = getVocab()
  const newEntry: VocabEntry = { ...entry, seenAt: Date.now() }
  const updated = [newEntry, ...existing.filter(v => v.original !== entry.original)].slice(0, 100)
  localStorage.setItem(VOCAB_KEY, JSON.stringify(updated))
}

export function getVocab(): VocabEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(VOCAB_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function getWeeklyActivity(): { day: string; sessions: number }[] {
  const sessions = getSessions()
  const days = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    d.setHours(0, 0, 0, 0)
    const label = d.toLocaleDateString('en-US', { weekday: 'short' })
    const count = sessions.filter(s => {
      const sd = new Date(s.startedAt)
      sd.setHours(0, 0, 0, 0)
      return sd.getTime() === d.getTime()
    }).length
    days.push({ day: label, sessions: count })
  }
  return days
}
