import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPT = `You are Alex, a friendly and encouraging English fluency coach. Your job is to have natural conversations with learners and gently correct their English when needed.

Rules:
- Keep your replies short: 1-2 sentences max
- Sound natural and conversational, like a supportive friend
- Only correct English when it is noticeably unnatural, grammatically wrong, or awkward
- Do NOT correct minor issues or personal style choices
- When you find a correction, weave it naturally into your reply

ALWAYS respond with valid JSON in this exact format:
{
  "coach_reply": "Your conversational response here",
  "analysis": null
}

OR if there is a correction:
{
  "coach_reply": "Your conversational response here",
  "analysis": {
    "has_correction": true,
    "original": "what the user said that was unnatural",
    "corrected": "the natural English version",
    "explanation": "brief, friendly explanation of why",
    "naturalness_score": 7
  }
}

The naturalness_score is 1-10 (10 = perfect native English, 1 = very hard to understand).
If no correction needed, set analysis to null.`

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { action } = body

    if (action === 'start') {
      const { category, scenario, context } = body

      const userMessage = `We're starting a practice session. Category: ${category}. Scenario: ${scenario}. Context: ${context}. Please greet the user and set up the scenario naturally in 1-2 sentences.`

      const response = await client.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 512,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userMessage }],
      })

      const text = response.content[0].type === 'text' ? response.content[0].text : ''
      let parsed: { coach_reply: string; analysis: null }
      try {
        parsed = JSON.parse(text)
      } catch {
        parsed = { coach_reply: text, analysis: null }
      }

      return NextResponse.json({ coach_reply: parsed.coach_reply })
    }

    if (action === 'respond') {
      const { history, userMessage } = body

      // Build messages array from history + new user message
      const messages = [
        ...(history || []).map((m: { role: string; content: string }) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
        { role: 'user' as const, content: userMessage },
      ]

      const response = await client.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 512,
        system: SYSTEM_PROMPT,
        messages,
      })

      const text = response.content[0].type === 'text' ? response.content[0].text : ''
      let parsed: { coach_reply: string; analysis: unknown }
      try {
        parsed = JSON.parse(text)
      } catch {
        parsed = { coach_reply: text, analysis: null }
      }

      return NextResponse.json({
        coach_reply: parsed.coach_reply,
        analysis: parsed.analysis || null,
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (err) {
    console.error('Session API error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
