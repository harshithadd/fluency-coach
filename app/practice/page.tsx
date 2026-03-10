'use client'

import { useReducer, useEffect, useRef, useState, useCallback, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { Volume2, VolumeX, ArrowLeft, Send } from 'lucide-react'
import VoiceButton from '@/components/VoiceButton'
import CorrectionPanel from '@/components/CorrectionPanel'
import { CATEGORIES, getCategoryById, getScenarioById } from '@/lib/categories'
import { saveSession, trackVocab } from '@/lib/storage'
import { Category, Scenario, Message, Analysis, Session } from '@/lib/types'
import Link from 'next/link'

// ---- Types ----
type Phase =
  | 'category-select'
  | 'scenario-select'
  | 'idle'
  | 'listening'
  | 'analyzing'
  | 'showing-correction'
  | 'done'

interface State {
  phase: Phase
  category: Category | null
  scenario: Scenario | null
  messages: Message[]
  pendingAnalysis: Analysis | null
  corrections: number
  sessionId: string
  voiceError: string | null
  textFallback: boolean
}

type Action =
  | { type: 'SELECT_CATEGORY'; category: Category }
  | { type: 'SELECT_SCENARIO'; scenario: Scenario }
  | { type: 'SESSION_STARTED'; message: Message }
  | { type: 'START_LISTENING' }
  | { type: 'STOP_LISTENING' }
  | { type: 'START_ANALYZING' }
  | { type: 'MESSAGE_RECEIVED'; userMessage: Message; coachMessage: Message; analysis: Analysis | null }
  | { type: 'DISMISS_CORRECTION' }
  | { type: 'SET_VOICE_ERROR'; error: string }
  | { type: 'SET_TEXT_FALLBACK' }
  | { type: 'END_SESSION' }
  | { type: 'RESET' }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SELECT_CATEGORY':
      return { ...state, category: action.category, phase: 'scenario-select' }
    case 'SELECT_SCENARIO':
      return { ...state, scenario: action.scenario, phase: 'idle', messages: [] }
    case 'SESSION_STARTED':
      return { ...state, messages: [action.message] }
    case 'START_LISTENING':
      return { ...state, phase: 'listening', voiceError: null }
    case 'STOP_LISTENING':
      return { ...state, phase: 'analyzing' }
    case 'START_ANALYZING':
      return { ...state, phase: 'analyzing' }
    case 'MESSAGE_RECEIVED': {
      const newMessages = [...state.messages, action.userMessage, action.coachMessage]
      const newCorrections = state.corrections + (action.analysis?.has_correction ? 1 : 0)
      if (action.analysis?.has_correction) {
        return {
          ...state,
          phase: 'showing-correction',
          messages: newMessages,
          pendingAnalysis: action.analysis,
          corrections: newCorrections,
        }
      }
      return { ...state, phase: 'idle', messages: newMessages, corrections: newCorrections }
    }
    case 'DISMISS_CORRECTION':
      return { ...state, phase: 'idle', pendingAnalysis: null }
    case 'SET_VOICE_ERROR':
      return { ...state, voiceError: action.error, phase: 'idle' }
    case 'SET_TEXT_FALLBACK':
      return { ...state, textFallback: true, voiceError: null }
    case 'END_SESSION':
      return { ...state, phase: 'done' }
    case 'RESET':
      return initialState()
    default:
      return state
  }
}

function initialState(): State {
  return {
    phase: 'category-select',
    category: null,
    scenario: null,
    messages: [],
    pendingAnalysis: null,
    corrections: 0,
    sessionId: `session-${Date.now()}`,
    voiceError: null,
    textFallback: false,
  }
}

// ---- Voice helpers ----
async function openMicStream(): Promise<MediaStream | null> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices()
    const inputs = devices.filter(d => d.kind === 'audioinput')

    const order = [
      inputs.find(d => /built.?in|macbook/i.test(d.label)),
      inputs.find(
        d =>
          !/virtual|zoom|teams|voicemeeter|blackhole/i.test(d.label) &&
          d.deviceId !== 'default' &&
          d.label !== ''
      ),
      inputs.find(d => d.deviceId !== 'default' && d.label !== ''),
      inputs.find(d => d.deviceId === 'default'),
    ].filter(Boolean) as MediaDeviceInfo[]

    for (const device of order) {
      try {
        return await navigator.mediaDevices.getUserMedia({
          audio: { deviceId: { exact: device.deviceId } },
        })
      } catch {
        continue
      }
    }
    return await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch {
    return null
  }
}

function speakText(text: string, muted: boolean) {
  if (muted || typeof window === 'undefined') return
  window.speechSynthesis.cancel()
  const utt = new SpeechSynthesisUtterance(text)
  utt.lang = 'en-US'
  utt.rate = 0.95
  window.speechSynthesis.speak(utt)
}

// ---- Main component (inner, uses useSearchParams) ----
function PracticeInner() {
  const searchParams = useSearchParams()
  const [state, dispatch] = useReducer(reducer, undefined, initialState)
  const [interim, setInterim] = useState('')
  const [textInput, setTextInput] = useState('')
  const [muted, setMuted] = useState(false)
  const [sessionSaved, setSessionSaved] = useState(false)

  const keepAliveRef = useRef<MediaStream | null>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [state.messages])

  // Auto-select category/scenario from URL params
  useEffect(() => {
    const catId = searchParams.get('category')
    if (catId && state.phase === 'category-select') {
      const cat = getCategoryById(catId)
      if (cat) dispatch({ type: 'SELECT_CATEGORY', category: cat })
    }
  }, [searchParams, state.phase])

  // Start session when scenario selected
  useEffect(() => {
    if (state.phase === 'idle' && state.scenario && state.messages.length === 0) {
      startSession()
    }
  }, [state.phase, state.scenario, state.messages.length])

  // Save session when done
  useEffect(() => {
    if (state.phase === 'done' && !sessionSaved && state.messages.length > 0) {
      setSessionSaved(true)
      const session: Session = {
        id: state.sessionId,
        categoryId: state.category?.id || '',
        scenarioId: state.scenario?.id || '',
        scenarioTitle: state.scenario?.title || '',
        messages: state.messages,
        startedAt: parseInt(state.sessionId.split('-')[1]),
        endedAt: Date.now(),
        corrections: state.corrections,
      }
      saveSession(session)
      // Track vocab from corrections
      state.messages.forEach(m => {
        if (m.analysis?.has_correction) {
          trackVocab({
            original: m.analysis.original,
            corrected: m.analysis.corrected,
            explanation: m.analysis.explanation,
          })
        }
      })
    }
  }, [state.phase, sessionSaved, state.messages, state.corrections, state.category, state.scenario, state.sessionId])

  const startSession = useCallback(async () => {
    if (!state.scenario || !state.category) return
    try {
      const res = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          category: state.category.label,
          scenario: state.scenario.title,
          context: state.scenario.context,
        }),
      })
      const data = await res.json()
      const msg: Message = {
        role: 'assistant',
        content: data.coach_reply,
        timestamp: Date.now(),
      }
      dispatch({ type: 'SESSION_STARTED', message: msg })
      speakText(data.coach_reply, muted)
    } catch (err) {
      console.error('Start session error', err)
    }
  }, [state.scenario, state.category, muted])

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop()
    recognitionRef.current = null
    keepAliveRef.current?.getTracks().forEach(t => t.stop())
    keepAliveRef.current = null
  }, [])

  const submitTranscript = useCallback(
    async (transcript: string) => {
      const text = transcript.trim()
      if (!text || !state.scenario) return

      setInterim('')
      dispatch({ type: 'START_ANALYZING' })

      const userMsg: Message = {
        role: 'user',
        content: text,
        timestamp: Date.now(),
      }

      try {
        const history = state.messages.map(m => ({ role: m.role, content: m.content }))
        const res = await fetch('/api/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'respond',
            history,
            userMessage: text,
          }),
        })
        const data = await res.json()
        const coachMsg: Message = {
          role: 'assistant',
          content: data.coach_reply,
          analysis: data.analysis,
          timestamp: Date.now(),
        }
        dispatch({ type: 'MESSAGE_RECEIVED', userMessage: userMsg, coachMessage: coachMsg, analysis: data.analysis })
        speakText(data.coach_reply, muted)
      } catch (err) {
        console.error('Submit error', err)
        dispatch({ type: 'SET_VOICE_ERROR', error: 'Failed to get response. Try again.' })
      }
    },
    [state.messages, state.scenario, muted]
  )

  const startListening = useCallback(async () => {
    if (state.phase !== 'idle') return

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any
    const SpeechRecognition = w.SpeechRecognition || w.webkitSpeechRecognition

    if (!SpeechRecognition) {
      dispatch({ type: 'SET_TEXT_FALLBACK' })
      return
    }

    // Open real mic stream first (keepAlive) so SR shares active audio pipeline
    const stream = await openMicStream()
    if (!stream) {
      dispatch({ type: 'SET_VOICE_ERROR', error: 'Could not access microphone.' })
      dispatch({ type: 'SET_TEXT_FALLBACK' })
      return
    }
    keepAliveRef.current = stream

    const r = new SpeechRecognition()
    r.continuous = false
    r.interimResults = true
    r.lang = 'en-US'

    let finalTranscript = ''

    r.onstart = () => {
      dispatch({ type: 'START_LISTENING' })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    r.onresult = (e: any) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i]
        if (result.isFinal) {
          finalTranscript += result[0].transcript
        } else {
          interim += result[0].transcript
        }
      }
      setInterim(finalTranscript + interim)
    }

    r.onend = () => {
      keepAliveRef.current?.getTracks().forEach(t => t.stop())
      keepAliveRef.current = null
      recognitionRef.current = null
      if (finalTranscript.trim()) {
        submitTranscript(finalTranscript)
      } else {
        setInterim('')
        dispatch({ type: 'SET_VOICE_ERROR', error: 'No speech detected. Try again.' })
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    r.onerror = (e: any) => {
      keepAliveRef.current?.getTracks().forEach(t => t.stop())
      keepAliveRef.current = null
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        dispatch({ type: 'SET_TEXT_FALLBACK' })
      } else {
        dispatch({ type: 'SET_VOICE_ERROR', error: `Voice error: ${e.error}. Using text input.` })
        dispatch({ type: 'SET_TEXT_FALLBACK' })
      }
    }

    recognitionRef.current = r
    r.start()
  }, [state.phase, submitTranscript])

  const handleVoiceButtonClick = () => {
    if (state.phase === 'listening') {
      stopListening()
    } else if (state.phase === 'idle') {
      startListening()
    }
  }

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!textInput.trim()) return
    const text = textInput.trim()
    setTextInput('')
    submitTranscript(text)
  }

  // ---- Phase: category select ----
  if (state.phase === 'category-select') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-white mb-2">Choose a category</h1>
        <p className="text-white/50 mb-6">What would you like to practice today?</p>
        <div className="grid gap-3">
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => dispatch({ type: 'SELECT_CATEGORY', category: cat })}
              className="bg-slate-800/50 border border-white/10 hover:border-violet-500/50 rounded-2xl p-5 text-left transition-all group cursor-pointer"
            >
              <div className="flex items-start gap-4">
                <span className="text-3xl">{cat.icon}</span>
                <div>
                  <h3 className="font-semibold text-white group-hover:text-violet-300 transition-colors">
                    {cat.label}
                  </h3>
                  <p className="text-sm text-white/40 mt-0.5">{cat.description}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  // ---- Phase: scenario select ----
  if (state.phase === 'scenario-select') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <button
          onClick={() => dispatch({ type: 'RESET' })}
          className="flex items-center gap-1.5 text-white/50 hover:text-white text-sm mb-6 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <div className="flex items-center gap-3 mb-6">
          <span className="text-2xl">{state.category?.icon}</span>
          <div>
            <h1 className="text-2xl font-bold text-white">{state.category?.label}</h1>
            <p className="text-white/40 text-sm">Choose a scenario</p>
          </div>
        </div>
        <div className="grid gap-3">
          {state.category?.scenarios.map(scenario => (
            <button
              key={scenario.id}
              onClick={() => dispatch({ type: 'SELECT_SCENARIO', scenario })}
              className="bg-slate-800/50 border border-white/10 hover:border-violet-500/50 rounded-2xl p-4 text-left transition-all group cursor-pointer"
            >
              <h3 className="font-semibold text-white group-hover:text-violet-300 transition-colors">
                {scenario.title}
              </h3>
              <p className="text-sm text-white/40 mt-1">{scenario.prompt}</p>
            </button>
          ))}
        </div>
      </div>
    )
  }

  // ---- Phase: done ----
  if (state.phase === 'done') {
    const userMessages = state.messages.filter(m => m.role === 'user').length
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="text-5xl mb-4">🎉</div>
        <h1 className="text-3xl font-bold text-white mb-2">Great session!</h1>
        <p className="text-white/50 mb-8">You practiced {state.scenario?.title}</p>
        <div className="grid grid-cols-2 gap-3 mb-8">
          <div className="bg-slate-800/50 border border-white/10 rounded-xl p-4">
            <p className="text-2xl font-bold text-white">{userMessages}</p>
            <p className="text-xs text-white/40 mt-0.5">Messages</p>
          </div>
          <div className="bg-slate-800/50 border border-white/10 rounded-xl p-4">
            <p className="text-2xl font-bold text-violet-400">{state.corrections}</p>
            <p className="text-xs text-white/40 mt-0.5">Corrections</p>
          </div>
        </div>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => dispatch({ type: 'RESET' })}
            className="px-5 py-2.5 bg-violet-600 hover:bg-violet-500 rounded-xl text-sm font-medium transition-colors cursor-pointer"
          >
            Practice again
          </button>
          <Link
            href="/progress"
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 border border-white/10 rounded-xl text-sm font-medium transition-colors"
          >
            View progress
          </Link>
        </div>
      </div>
    )
  }

  // ---- Active session ----
  const isListening = state.phase === 'listening'
  const isAnalyzing = state.phase === 'analyzing'
  const showCorrection = state.phase === 'showing-correction' && state.pendingAnalysis

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 flex flex-col h-[calc(100vh-56px)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => dispatch({ type: 'RESET' })}
            className="text-white/40 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <p className="text-xs text-white/40">{state.category?.label}</p>
            <p className="font-semibold text-white text-sm">{state.scenario?.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => dispatch({ type: 'END_SESSION' })}
            className="px-3 py-1.5 text-xs text-white/40 hover:text-white border border-white/10 hover:border-white/20 rounded-lg transition-colors cursor-pointer"
          >
            End session
          </button>
          <button
            onClick={() => {
              setMuted(m => !m)
              if (!muted) window.speechSynthesis.cancel()
            }}
            className="p-1.5 text-white/40 hover:text-white transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pb-2">
        {state.messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-full bg-violet-600 flex items-center justify-center text-xs font-bold mr-2 flex-shrink-0 mt-0.5">
                A
              </div>
            )}
            <div
              className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                msg.role === 'user'
                  ? 'bg-violet-600 text-white rounded-tr-sm'
                  : 'bg-slate-800 text-white/90 rounded-tl-sm'
              }`}
            >
              {msg.content}
            </div>
          </motion.div>
        ))}

        {/* Interim transcript */}
        {isListening && interim && (
          <div className="flex justify-end">
            <div className="max-w-[80%] px-4 py-2.5 rounded-2xl text-sm bg-violet-600/40 text-white/70 rounded-tr-sm italic">
              {interim}
            </div>
          </div>
        )}

        {/* Analyzing indicator */}
        {isAnalyzing && (
          <div className="flex justify-start">
            <div className="w-7 h-7 rounded-full bg-violet-600 flex items-center justify-center text-xs font-bold mr-2 flex-shrink-0">
              A
            </div>
            <div className="bg-slate-800 px-4 py-2.5 rounded-2xl rounded-tl-sm">
              <div className="flex gap-1 items-center h-4">
                {[0, 0.2, 0.4].map(delay => (
                  <motion.span
                    key={delay}
                    className="w-1.5 h-1.5 rounded-full bg-white/40"
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 0.8, repeat: Infinity, delay }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Correction panel */}
      <AnimatePresence>
        {showCorrection && state.pendingAnalysis && (
          <div className="flex-shrink-0 my-2">
            <CorrectionPanel
              analysis={state.pendingAnalysis}
              onSkip={() => dispatch({ type: 'DISMISS_CORRECTION' })}
              onRepeat={() => {
                speakText(state.pendingAnalysis!.corrected, muted)
              }}
            />
          </div>
        )}
      </AnimatePresence>

      {/* Error notice */}
      {state.voiceError && (
        <p className="text-xs text-rose-400 text-center flex-shrink-0 mb-1">{state.voiceError}</p>
      )}

      {/* Input area */}
      <div className="flex-shrink-0 pt-2 border-t border-white/10">
        {state.textFallback ? (
          /* Text input fallback */
          <form onSubmit={handleTextSubmit} className="flex gap-2">
            <textarea
              ref={textareaRef}
              value={textInput}
              onChange={e => setTextInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleTextSubmit(e)
                }
              }}
              placeholder="Type your message..."
              rows={2}
              disabled={isAnalyzing || !!showCorrection}
              className="flex-1 bg-slate-800 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 resize-none focus:outline-none focus:border-violet-500/50 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!textInput.trim() || isAnalyzing || !!showCorrection}
              className="px-4 py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-30 rounded-xl transition-colors cursor-pointer self-end"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        ) : (
          /* Voice input */
          <div className="flex flex-col items-center gap-3 py-2">
            <VoiceButton
              state={isListening ? 'listening' : isAnalyzing ? 'analyzing' : 'idle'}
              onClick={handleVoiceButtonClick}
              disabled={!!showCorrection}
            />
            <p className="text-xs text-white/40">
              {isListening ? 'Listening… tap to stop' : isAnalyzing ? 'Thinking…' : 'Tap to speak'}
            </p>
            <button
              onClick={() => dispatch({ type: 'SET_TEXT_FALLBACK' })}
              className="text-xs text-white/30 hover:text-white/50 transition-colors cursor-pointer"
            >
              Switch to text input
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ---- Wrapper with Suspense for useSearchParams ----
export default function PracticePage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen text-white/40">Loading…</div>}>
      <PracticeInner />
    </Suspense>
  )
}
