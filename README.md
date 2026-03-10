# FluentAI — English Fluency Coach

A voice-based English fluency coaching app powered by Claude AI. Have real conversations in English, get gentle corrections, and track your progress over time.

![Next.js](https://img.shields.io/badge/Next.js_15-black?style=flat&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![Claude AI](https://img.shields.io/badge/Claude_Sonnet-D97706?style=flat)

---

## What It Does

- 🎤 **Voice conversations** — speak naturally, the AI coach listens and responds
- 🧠 **Smart corrections** — only flags genuinely unnatural or incorrect English (not nit-picking)
- 📊 **Progress tracking** — scores, streaks, correction history
- 💬 **12 real-world scenarios** — office meetings, restaurant orders, networking events, and more
- ⌨️ **Text fallback** — type your responses if voice isn't available

---

## Prerequisites

- **Node.js** v18 or higher — [download](https://nodejs.org)
- **Anthropic API key** — [get one here](https://console.anthropic.com)
- **Google Chrome** (recommended for best voice support)

---

## Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/fluency-coach.git
cd fluency-coach
```

### 2. Install dependencies

```bash
npm install
```

### 3. Add your API key

Create a `.env.local` file in the project root:

```bash
cp .env.example .env.local
```

Then open `.env.local` and add your key:

```
ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

> Get your API key at [console.anthropic.com](https://console.anthropic.com) → API Keys → Create Key

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in Chrome.

---

## Microphone Setup (Important)

The app uses your browser's built-in speech recognition. First time you open the practice page:

1. Chrome will show a **microphone permission popup** in the address bar
2. Click **Allow**
3. That's it — voice will work from then on

**If the mic stops working later:**
- Click the 🔒 lock icon in Chrome's address bar
- Click **Reset permissions**
- Reload the page
- Click **Allow** on the popup again

> The app works best in **Google Chrome**. It also works in Microsoft Edge. Safari has limited Web Speech API support.

---

## Project Structure

```
fluency-coach/
├── app/
│   ├── page.tsx              # Dashboard
│   ├── practice/
│   │   └── page.tsx          # Voice practice UI
│   ├── progress/
│   │   └── page.tsx          # Progress & stats
│   └── api/
│       └── session/
│           └── route.ts      # Claude AI endpoint
├── components/
│   ├── NavBar.tsx
│   ├── VoiceButton.tsx
│   └── CorrectionPanel.tsx
├── lib/
│   ├── types.ts              # TypeScript interfaces
│   ├── categories.ts         # Practice scenarios
│   └── storage.ts            # localStorage helpers
├── CLAUDE.md                 # AI assistant context (for Claude Code users)
└── .env.local                # Your API key (not committed)
```

---

## Build for Production

```bash
npm run build
npm start
```

Or deploy instantly to [Vercel](https://vercel.com) — just add `ANTHROPIC_API_KEY` in your Vercel project environment variables.

---

## Tech Stack

| | |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Animation | Framer Motion |
| AI | Anthropic Claude (`claude-sonnet-4-6`) |
| Voice Input | Web Speech API (`webkitSpeechRecognition`) |
| Voice Output | Web Speech Synthesis API |
| Storage | localStorage (no database needed) |

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | ✅ Yes | Your Anthropic API key |

---

## License

MIT
