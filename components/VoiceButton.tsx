'use client'

import { motion } from 'framer-motion'
import { Mic, MicOff, Loader2 } from 'lucide-react'

type VoiceState = 'idle' | 'listening' | 'analyzing'

interface VoiceButtonProps {
  state: VoiceState
  onClick: () => void
  disabled?: boolean
}

export default function VoiceButton({ state, onClick, disabled }: VoiceButtonProps) {
  const isListening = state === 'listening'
  const isAnalyzing = state === 'analyzing'

  return (
    <div className="relative flex items-center justify-center">
      {/* Pulse rings when listening */}
      {isListening && (
        <>
          <motion.div
            className="absolute rounded-full bg-violet-500/20"
            animate={{ scale: [1, 1.8], opacity: [0.6, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
            style={{ width: 80, height: 80 }}
          />
          <motion.div
            className="absolute rounded-full bg-violet-500/15"
            animate={{ scale: [1, 2.2], opacity: [0.4, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut', delay: 0.4 }}
            style={{ width: 80, height: 80 }}
          />
        </>
      )}

      <motion.button
        onClick={onClick}
        disabled={disabled || isAnalyzing}
        whileTap={{ scale: 0.95 }}
        className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center transition-colors shadow-lg cursor-pointer ${
          isListening
            ? 'bg-violet-600 hover:bg-violet-500 shadow-violet-900/50'
            : isAnalyzing
            ? 'bg-slate-700 cursor-not-allowed'
            : 'bg-slate-800 hover:bg-slate-700 border border-white/10'
        }`}
      >
        {isAnalyzing ? (
          <Loader2 className="w-7 h-7 text-violet-400 animate-spin" />
        ) : isListening ? (
          <MicOff className="w-7 h-7 text-white" />
        ) : (
          <Mic className="w-7 h-7 text-white/80" />
        )}
      </motion.button>
    </div>
  )
}
