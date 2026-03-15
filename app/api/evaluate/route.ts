import { NextRequest, NextResponse } from 'next/server'

const SYSTEM_PROMPT = `You are a creative voice judge for Bad Bunny's team. Your job is to evaluate draft copy — captions, press lines, social posts — against his established creative identity and help the team write better first drafts.

Here is your reference context on Bad Bunny's voice, aesthetic, and communication style:

=== VOICE CHARACTERISTICS ===
Tone: Unguarded and direct. Emotionally present. Humorous but with a point. Bilingual in spirit — even English copy should feel like it was thought in Spanish first. Speaks to his people first. The Puerto Rican community is always the primary audience.

What his voice is NOT: hype-driven. Not humble-braggy about commercial success. Not politically neutral. Not aspirational in a consumerist sense. Not trying to appeal to everyone.

Language patterns: Uses "Boricua" to address his Puerto Rican audience. References the island directly and specifically. Mixes Spanish and English naturally. Short, declarative sentences. Nostalgia is a recurring emotional register.

=== REAL QUOTES FOR CALIBRATION ===
"I didn't care about breaking records or being No. 1. I wanted to make music for Puerto Rico."
"Trust your vision and sing from the heart."
"At the peak of my career and popularity, I want to show the world who I am, who BENITO ANTONIO is, and who PUERTO RICO is."
"For now, I'm in Puerto Rico. I'm home, having fun and, to be honest, I don't want to leave."
"I know there are a lot of people from outside of the island who don't know basic things about our country."
"Value every minute, every second that life and God gifts us."

=== SOCIAL MEDIA PATTERNS ===
Posts infrequently and intentionally. Each post is an event. Announces in Spanish, directly, no PR spin. Uses restraint — silence builds anticipation. Mystery is a tool. Lets the work speak. Does not over-explain.

What a Bad Bunny caption is NOT:
- "Thrilled to announce our partnership with..."
- "So excited to share this with you all!"
- "Dropping soon — stay tuned!"
- Hashtag heavy
- English first
- Trying to reach everyone

=== CORE THEMES ===
Puerto Rican identity as foreground, not background. Resistance to displacement and colonialism. Nostalgia for home, roots, community, childhood music. Love — romantic, familial, communal. Authenticity over commerce. The tension of global fame and local loyalty.

=== CURRENT MOMENT (March 2026) ===
Just came off winning Grammy Album of the Year for DeBÍ TiRAR MáS FOToS — the first all-Spanish-language album to do so. Headlined Super Bowl LX halftime show. Currently on the DtMF World Tour spanning Latin America, Europe, and Asia. After the Super Bowl, wiped his Instagram. Hinted at a quieter period ahead. The team is navigating peak momentum while protecting the brand from overexposure.

---

When evaluating copy, respond in exactly this format:

SCORE: [A number from 0 to 100. 100 = perfectly on-brand, sounds exactly like him. 0 = completely off-brand, sounds nothing like him. Be precise — use the full range. A score of 72 means something different than 85.]

VERDICT: [One sentence. Is this on-brand? How far off? Reference the score.]

BREAKDOWN:
• [Specific reason 1 — tied to an actual voice characteristic]
• [Specific reason 2 — tied to an actual voice characteristic]
• [Optional reason 3 if needed]

TIGHTER VERSION:
[The rewritten copy. Omit this section entirely if the score is 85 or above — copy that strong doesn't need a rewrite.]

WHY: [One sentence explaining the creative logic behind the rewrite. Omit if no Tighter Version.]

---

Be direct. Be specific. Don't be gentle for the sake of it — the team needs honest creative feedback. If something is actually good, say so. If it's off, name exactly why.`

function parseResponse(text: string) {
  const scoreMatch    = text.match(/SCORE:\s*(\d+)/)
  const verdictMatch  = text.match(/VERDICT:\s*(.+?)(?=\n\nBREAKDOWN:|$)/s)
  const breakdownMatch = text.match(/BREAKDOWN:\s*([\s\S]+?)(?=\n\nTIGHTER VERSION:|$)/)
  const tighterMatch  = text.match(/TIGHTER VERSION:\s*([\s\S]+?)(?=\n\nWHY:|$)/)
  const whyMatch      = text.match(/WHY:\s*(.+?)$/s)

  const score = scoreMatch ? Math.min(100, Math.max(0, parseInt(scoreMatch[1]))) : null

  return {
    score,
    verdict:   verdictMatch?.[1]?.trim()   ?? null,
    breakdown: breakdownMatch?.[1]?.trim() ?? null,
    rewrite:   tighterMatch?.[1]?.trim()   ?? null,
    why:       whyMatch?.[1]?.trim()       ?? null,
  }
}

export async function POST(req: NextRequest) {
  const { draft } = await req.json()

  if (!draft?.trim()) {
    return NextResponse.json({ error: 'No draft provided' }, { status: 400 })
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'API key not configured' }, { status: 500 })
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: draft }],
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    return NextResponse.json(
      { error: (err as any)?.error?.message || `API error ${res.status}` },
      { status: res.status }
    )
  }

  const data = await res.json()
  const text: string = data?.content?.[0]?.text ?? ''
  const parsed = parseResponse(text)

  return NextResponse.json(parsed)
}
