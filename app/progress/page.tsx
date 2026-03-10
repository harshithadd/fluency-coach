'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getSessions, getStreak, getTotalStats, getVocab, getWeeklyActivity } from '@/lib/storage'
import { Session, VocabEntry } from '@/lib/types'
import { Flame, BarChart2, BookOpen, MessageSquare } from 'lucide-react'

export default function ProgressPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [streak, setStreak] = useState(0)
  const [stats, setStats] = useState({ totalSessions: 0, totalCorrections: 0, totalMessages: 0 })
  const [vocab, setVocab] = useState<VocabEntry[]>([])
  const [weekly, setWeekly] = useState<{ day: string; sessions: number }[]>([])

  useEffect(() => {
    setSessions(getSessions())
    setStreak(getStreak())
    setStats(getTotalStats())
    setVocab(getVocab().slice(0, 10))
    setWeekly(getWeeklyActivity())
  }, [])

  const maxSessions = Math.max(...weekly.map(d => d.sessions), 1)

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Your Progress</h1>
        <p className="text-white/40 text-sm mt-1">Track your English fluency journey</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={<Flame className="w-5 h-5 text-orange-400" />} value={streak} label="Day streak" />
        <StatCard icon={<BarChart2 className="w-5 h-5 text-violet-400" />} value={stats.totalSessions} label="Sessions" />
        <StatCard icon={<MessageSquare className="w-5 h-5 text-sky-400" />} value={stats.totalMessages} label="Messages" />
        <StatCard icon={<BookOpen className="w-5 h-5 text-emerald-400" />} value={stats.totalCorrections} label="Corrections" />
      </div>

      {/* Weekly activity bar chart */}
      <div className="bg-slate-800/40 border border-white/10 rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-white/70 mb-4">This week</h2>
        <div className="flex items-end gap-2 h-24">
          {weekly.map(({ day, sessions: count }) => (
            <div key={day} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full flex flex-col justify-end" style={{ height: 80 }}>
                <div
                  className="w-full rounded-t-md bg-violet-600/70 transition-all"
                  style={{
                    height: `${(count / maxSessions) * 80}px`,
                    minHeight: count > 0 ? 4 : 0,
                  }}
                />
              </div>
              <span className="text-xs text-white/30">{day}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Vocabulary coaching */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-3">Vocabulary Corrections</h2>
        {vocab.length === 0 ? (
          <div className="bg-slate-800/30 border border-white/10 rounded-2xl p-6 text-center">
            <p className="text-white/40 text-sm">No corrections yet. Start practicing to build your vocabulary!</p>
            <Link
              href="/practice"
              className="mt-3 inline-block px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-sm font-medium transition-colors"
            >
              Start practicing
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {vocab.map((entry, i) => (
              <div key={i} className="bg-slate-800/40 border border-white/10 rounded-xl p-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <div className="flex-1">
                    <p className="text-sm text-rose-400 line-through">{entry.original}</p>
                    <p className="text-sm text-emerald-400 font-medium mt-0.5">{entry.corrected}</p>
                  </div>
                  <p className="text-xs text-white/40 flex-shrink-0">
                    {new Date(entry.seenAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                </div>
                <p className="text-xs text-white/50 mt-2">{entry.explanation}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent sessions */}
      {sessions.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-white mb-3">Session History</h2>
          <div className="space-y-2">
            {sessions.slice(0, 10).map(session => (
              <div
                key={session.id}
                className="bg-slate-800/40 border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-white text-sm">{session.scenarioTitle}</p>
                  <p className="text-xs text-white/30 mt-0.5">
                    {new Date(session.startedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs text-white/40">
                  <span>{session.messages.filter(m => m.role === 'user').length} turns</span>
                  {session.corrections > 0 && (
                    <span className="text-violet-400">{session.corrections} fixed</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode
  value: number
  label: string
}) {
  return (
    <div className="bg-slate-800/50 border border-white/10 rounded-2xl p-4 text-center">
      <div className="flex items-center justify-center gap-1.5 mb-1">
        {icon}
        <span className="text-2xl font-bold text-white">{value}</span>
      </div>
      <p className="text-xs text-white/40">{label}</p>
    </div>
  )
}
