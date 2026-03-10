'use client'

import { motion } from 'framer-motion'
import { Analysis } from '@/lib/types'
import { X, RotateCcw } from 'lucide-react'

interface CorrectionPanelProps {
  analysis: Analysis
  onSkip: () => void
  onRepeat: () => void
}

export default function CorrectionPanel({ analysis, onSkip, onRepeat }: CorrectionPanelProps) {
  const score = analysis.naturalness_score

  const scoreColor =
    score >= 8 ? 'text-emerald-400' : score >= 5 ? 'text-yellow-400' : 'text-rose-400'
  const scoreBg =
    score >= 8 ? 'bg-emerald-500/20' : score >= 5 ? 'bg-yellow-500/20' : 'bg-rose-500/20'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="bg-slate-800/80 border border-violet-500/30 rounded-2xl p-4 space-y-3"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-violet-400 uppercase tracking-wider">
          Correction
        </span>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${scoreBg} ${scoreColor}`}>
          {score}/10
        </span>
      </div>

      <div className="space-y-2">
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
          <p className="text-xs text-rose-400 font-medium mb-0.5">You said</p>
          <p className="text-sm text-white/80 line-through">{analysis.original}</p>
        </div>
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
          <p className="text-xs text-emerald-400 font-medium mb-0.5">More natural</p>
          <p className="text-sm text-white font-medium">{analysis.corrected}</p>
        </div>
      </div>

      <p className="text-sm text-white/60">{analysis.explanation}</p>

      <div className="flex gap-2 pt-1">
        <button
          onClick={onRepeat}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600/20 text-violet-300 text-sm font-medium hover:bg-violet-600/30 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Repeat it
        </button>
        <button
          onClick={onSkip}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 text-white/50 text-sm font-medium hover:bg-white/10 hover:text-white/70 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Got it
        </button>
      </div>
    </motion.div>
  )
}
