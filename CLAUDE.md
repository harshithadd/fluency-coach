# FluentAI — English Fluency Coach

A voice-based English fluency coaching app. The AI coach (Alex) has natural conversations with the user, corrects unnatural English, and tracks progress over time.

## Tech Stack

- **Framework**: Next.js 15 App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Animation**: Framer Motion
- **AI**: Anthropic SDK (`@anthropic-ai/sdk`) — model `claude-sonnet-4-6`
- **Voice input**: Browser Web Speech API (`webkitSpeechRecognition`)
- **Voice output**: Browser Speech Synthesis API (`speechSynthesis`)
- **Storage**: localStorage only (no database)

## Setup

```bash
npx create-next-app@latest fluency-coach --typescript --tailwind --app --no-src-dir --no-import-alias
cd fluency-coach
npm install @anthropic-ai/sdk framer-motion lucide-react
```

Create `.env.local`:
```
ANTHROPIC_API_KEY=your_key_here
```

## File Structure

```
app/
  layout.tsx          # Root layout with NavBar, dark background (#0d0d14)
  page.tsx            # Dashboard — stats, category cards, recent sessions
  globals.css         # Dark theme globals
  practice/
    page.tsx          # Main voice practice UI (state machine)
  progress/
    page.tsx          # Progress charts, corrections history
  api/
    session/
      route.ts        # POST — Anthropic API (start + respond actions)
components/
  NavBar.tsx          # Top nav with active link highlighting
  VoiceButton.tsx     # Big circle button, pulses when listening
  CorrectionPanel.tsx # Shows original/corrected/explanation + skip/repeat
lib/
  types.ts            # TypeScript interfaces
  categories.ts       # 3 categories × 4 scenarios
  storage.ts          # localStorage helpers
```

## API Route — `/api/session`

POST with JSON body. Two actions:

**Start session:**
```json
{ "action": "start", "category": "office", "scenario": "Team Meeting", "context": "..." }
```
Returns: `{ "coach_reply": "string" }`

**Respond:**
```json
{ "action": "respond", "history": [{ "role": "user"|"assistant", "content": "string" }], "userMessage": "string" }
```
Returns:
```json
{
  "coach_reply": "string",
  "analysis": {
    "has_correction": true,
    "original": "what user said",
    "corrected": "natural version",
    "explanation": "brief friendly reason",
    "naturalness_score": 7
  } | null
}
```

**System prompt for Claude:**
> You are Alex, a friendly English fluency coach. Keep replies to 1-2 sentences. Only correct noticeably unnatural or wrong English. Always respond in JSON with `coach_reply` and `analysis` fields. `naturalness_score` is 1-10. Set `analysis` to null if no correction needed.

## Categories (`/lib/categories.ts`)

3 categories, 4 scenarios each:

- **Office & Work** (💼): Team Meeting, Email Writing, Giving a Presentation, Receiving Feedback
- **Social & Daily Life** (🗣️): At a Restaurant, Shopping, Travel & Directions, Doctor Appointment
- **Small Talk & Networking** (☕): Introducing Yourself, Weekend Plans, Sharing Opinions, Talking About Hobbies

Each scenario has: `id`, `title`, `prompt` (sets the scene), `context` (coaching focus)

## Practice Page State Machine

Phases: `category-select` → `scenario-select` → `idle` → `listening` → `analyzing` → `showing-correction` → `done`

- `idle`: mic button visible, waiting for user to tap
- `listening`: recording, shows live interim transcript
- `analyzing`: API call in progress, spinner
- `showing-correction`: CorrectionPanel visible with skip/repeat options
- `done`: session summary screen

## Voice Input — Critical Implementation

**Problem:** Chrome on macOS often fails with `not-allowed` on `webkitSpeechRecognition` because the macOS system default audio device is a virtual Zoom/Teams device that's inactive. `getUserMedia({ audio: true })` returns `NotFoundError` for the same reason.

**Fix:** Find the real working mic first, hold it open, then start SR — it shares the active audio pipeline.

```typescript
// 1. Find a real working mic device
async function openMicStream(): Promise<MediaStream | null> {
  const devices = await navigator.mediaDevices.enumerateDevices()
  const inputs = devices.filter(d => d.kind === 'audioinput')
  const order = [
    inputs.find(d => /built.?in|macbook/i.test(d.label)),
    inputs.find(d => !/virtual|zoom|teams|voicemeeter|blackhole/i.test(d.label) && d.deviceId !== 'default'),
    inputs.find(d => d.deviceId !== 'default'),
    inputs.find(d => d.deviceId === 'default'),
  ].filter(Boolean) as MediaDeviceInfo[]

  for (const device of order) {
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: device.deviceId } } })
    } catch { continue }
  }
  try { return await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { return null }
}

// 2. Start listening — open mic first, keep alive, then start SR
async function startListening() {
  const stream = await openMicStream()
  if (!stream) { /* show error */ return }

  keepAliveStreamRef.current = stream  // hold open so SR shares this pipeline

  const r = new (window.SpeechRecognition || window.webkitSpeechRecognition)()
  r.continuous = false  // restarts on silence — avoids Google timeout errors
  r.interimResults = true
  r.lang = 'en-US'
  // onresult: accumulate transcript across sessions
  // onend: if manualStop → submit; else → restart session (silence handling)
  // onerror not-allowed → fall back to text input
  r.start()
}

// 3. On stop: recognitionRef.current.stop() → triggers onend → submit transcript
// 4. Release keepAliveStream in onend/onerror
```

**Also important:** If Chrome's mic permission is in a stale denied state, none of this helps. Fix: click the 🔒 lock icon in Chrome address bar → Reset permissions → reload → click Allow on the popup.

## Voice Output (Text-to-Speech)

```typescript
const speak = (text: string) => {
  const utter = new SpeechSynthesisUtterance(text)
  utter.lang = 'en-US'
  utter.rate = 0.95
  // Prefer Google US English voice if available
  const voices = window.speechSynthesis.getVoices()
  const voice = voices.find(v => v.name === 'Google US English') || voices.find(v => v.lang === 'en-US')
  if (voice) utter.voice = voice
  window.speechSynthesis.speak(utter)
}
```

Include a mute toggle button in the practice UI header.

## TypeScript Types (`/lib/types.ts`)

```typescript
interface Category { id: string; label: string; icon: string; description: string; scenarios: Scenario[] }
interface Scenario { id: string; title: string; prompt: string; context: string }
interface Analysis { has_correction: boolean; original: string; corrected: string; explanation: string; naturalness_score: number }
interface Message { role: 'user' | 'assistant'; content: string; analysis?: Analysis | null; timestamp: number }
interface Session { id: string; categoryId: string; scenarioId: string; scenarioTitle: string; messages: Message[]; startedAt: number; endedAt?: number; corrections: number }
interface VocabEntry { original: string; corrected: string; explanation: string; seenAt: number }
```

## Storage (`/lib/storage.ts`)

localStorage keys:
- `fluentai_sessions` — `Session[]`
- `fluentai_vocab` — `VocabEntry[]`

Helpers: `saveSession`, `getSessions`, `getStreak`, `trackVocab`, `getWeeklyActivity`

## UI Design

- Background: `#0d0d14`
- Cards: `#13131e` with `border border-white/10`
- Accent: indigo-500 / violet-500 gradient
- Text: white (primary), zinc-400 (secondary), zinc-600 (muted)
- Voice button: 80px circle, indigo gradient, pulses with Framer Motion when listening
- All pages use `max-w-2xl mx-auto px-4` layout
