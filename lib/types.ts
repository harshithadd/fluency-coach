export interface Category {
  id: string
  label: string
  icon: string
  description: string
  scenarios: Scenario[]
}

export interface Scenario {
  id: string
  title: string
  prompt: string
  context: string
}

export interface Analysis {
  has_correction: boolean
  original: string
  corrected: string
  explanation: string
  naturalness_score: number
}

export interface Message {
  role: 'user' | 'assistant'
  content: string
  analysis?: Analysis | null
  timestamp: number
}

export interface Session {
  id: string
  categoryId: string
  scenarioId: string
  scenarioTitle: string
  messages: Message[]
  startedAt: number
  endedAt?: number
  corrections: number
}

export interface VocabEntry {
  original: string
  corrected: string
  explanation: string
  seenAt: number
}
