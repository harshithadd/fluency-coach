'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CATEGORIES } from '@/lib/categories'
import { getRecentSessions, getStreak, getTotalStats } from '@/lib/storage'
import { Session } from '@/lib/types'
import { Flame, MessageSquare, BookOpen, Zap } from 'lucide-react'

export default function Dashboard() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [streak, setStreak] = useState(0)
  const [stats, setStats] = useState({ totalSessions: 0, totalCorrections: 0, totalMessages: 0 })

  useEffect(() => {
    setSessions(getRecentSessions(4))
    setStreak(getStreak())
    setStats(getTotalStats())
  }, [])

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Hero */}
      <div className="text-center py-4">
        <h1 className="text-4xl font-bold text-white mb-2">
          Hi, ready to practice? 👋
        </h1>
        <p className="text-white/50 text-lg">
          Chat with Alex, your English fluency coach
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-slate-800/50 border border-white/10 rounded-2xl p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <Flame className="w-4 h-4 text-orange-400" />
            <span className="text-2xl font-bold text-white">{streak}</span>
          </div>
          <p className="text-xs text-white/40">Day streak</p>
        </div>
        <div className="bg-slate-800/50 border border-white/10 rounded-2xl p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <MessageSquare className="w-4 h-4 text-violet-400" />
            <span className="text-2xl font-bold text-white">{stats.totalMessages}</span>
          </div>
          <p className="text-xs text-white/40">Messages sent</p>
        </div>
        <div className="bg-slate-800/50 border border-white/10 rounded-2xl p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span className="text-2xl font-bold text-white">{stats.totalCorrections}</span>
          </div>
          <p className="text-xs text-white/40">Corrections learned</p>
        </div>
      </div>

      {/* Practice categories */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Practice Categories</h2>
          <Link
            href="/practice"
            className="text-sm text-violet-400 hover:text-violet-300 transition-colors"
          >
            Start practicing →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {CATEGORIES.map(cat => (
            <Link
              key={cat.id}
              href={`/practice?category=${cat.id}`}
              className="bg-slate-800/50 border border-white/10 hover:border-violet-500/50 rounded-2xl p-4 transition-all group"
            >
              <div className="text-2xl mb-2">{cat.icon}</div>
              <h3 className="font-semibold text-white group-hover:text-violet-300 transition-colors">
                {cat.label}
              </h3>
              <p className="text-xs text-white/40 mt-1">{cat.description}</p>
              <p className="text-xs text-violet-400 mt-3">{cat.scenarios.length} scenarios</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent sessions */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-4">Recent Sessions</h2>
        {sessions.length === 0 ? (
          <div className="bg-slate-800/30 border border-white/10 rounded-2xl p-8 text-center">
            <Zap className="w-8 h-8 text-violet-400 mx-auto mb-3" />
            <p className="text-white/50">No sessions yet. Start your first practice!</p>
            <Link
              href="/practice"
              className="mt-4 inline-block px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-sm font-medium transition-colors"
            >
              Start now
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {sessions.map(session => (
              <div
                key={session.id}
                className="bg-slate-800/40 border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-white text-sm">{session.scenarioTitle}</p>
                  <p className="text-xs text-white/40 mt-0.5">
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
                    <span className="text-violet-400">{session.corrections} corrections</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
