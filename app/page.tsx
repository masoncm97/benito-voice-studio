'use client'

import { useEffect, useRef, useState } from 'react'

type Result = {
  score: number | null
  verdict: string | null
  breakdown: string | null
  rewrite: string | null
  why: string | null
}

const CHIPS = [
  { label: "So excited to announce our partnership with [Brand]. More soon! ✗", value: "So excited to announce our partnership with [Brand]. More soon!" },
  { label: "New dates just dropped. Get yours before they're gone. Link in bio. ✗", value: "New dates just dropped. Get yours before they're gone. Link in bio." },
  { label: "Puerto Rico, esto es pa' ustedes. Siempre pa' ustedes. ✓", value: "Puerto Rico, esto es pa' ustedes. Siempre pa' ustedes." },
  { label: "DeBÍ TiRAR MáS FOToS. Gracias, Boricua. De verdad. ✓", value: "DeBÍ TiRAR MáS FOToS. Gracias, Boricua. De verdad." },
]

function scoreClass(n: number | null) {
  if (n === null) return 'score-red'
  if (n >= 85) return 'score-green'
  if (n >= 60) return 'score-yellow'
  return 'score-red'
}

export default function Page() {
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [fillWidth, setFillWidth] = useState(0)
  const outputRef = useRef<HTMLDivElement>(null)

  // Animate score bar after result arrives
  useEffect(() => {
    if (result?.score != null) {
      setFillWidth(0)
      const t = setTimeout(() => setFillWidth(result.score!), 50)
      return () => clearTimeout(t)
    }
  }, [result?.score])

  // Scroll to output
  useEffect(() => {
    if (result) {
      setTimeout(() => outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    }
  }, [result])

  async function evaluate() {
    if (!draft.trim()) {
      setError('Paste some copy to evaluate first.')
      return
    }
    setLoading(true)
    setError(null)
    setResult(null)
    setFillWidth(0)

    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || `Error ${res.status}`)
      setResult(data)
    } catch (e: any) {
      setError(e.message || 'Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const cls = scoreClass(result?.score ?? null)
  const showRewrite = result && (result.score === null || result.score < 85)

  return (
    <div className="container">
      <header>
        <div className="studio-label">Creative Tool</div>
        <h1>BENITO VOICE STUDIO</h1>
        <p className="subtitle">Creative Voice Judge — Bad Bunny Team</p>
        <div className="divider" />
      </header>

      <div className="section">
        <label htmlFor="draft">Draft Copy</label>
        <textarea
          id="draft"
          placeholder="Paste a caption, press line, or social post..."
          value={draft}
          onChange={e => setDraft(e.target.value)}
        />
      </div>

      <div className="chips-label">Try an example</div>
      <div className="chips">
        {CHIPS.map(chip => (
          <div
            key={chip.value}
            className="chip"
            onClick={() => setDraft(chip.value)}
          >
            {chip.label}
          </div>
        ))}
      </div>

      <button
        className="btn-evaluate"
        onClick={evaluate}
        disabled={loading}
      >
        Evaluate Voice
      </button>

      {loading && (
        <div className="loading">
          <div className="spinner" />
          <span>Reading the draft...</span>
        </div>
      )}

      {error && (
        <div className="error-box">{error}</div>
      )}

      {result && (
        <div className="output-wrap" ref={outputRef}>
          {/* Score bar */}
          <div className="score-bar-wrap">
            <div className="score-bar-header">
              <span className="score-label">Voice Score</span>
              <span className={`score-number ${cls}`}>
                {result.score ?? '—'}
              </span>
            </div>
            <div className="score-track">
              <div
                className={`score-fill ${cls}`}
                style={{ width: `${fillWidth}%` }}
              />
            </div>
          </div>

          {/* Verdict */}
          <div className={`output-block verdict ${cls}`}>
            <div className="output-tag">Verdict</div>
            <div className="output-content">{result.verdict}</div>
          </div>

          {/* Breakdown */}
          <div className="output-block">
            <div className="output-tag">Breakdown</div>
            <div className="output-content">{result.breakdown}</div>
          </div>

          {/* Tighter Version — hidden at 85+ */}
          {showRewrite && (result.rewrite || result.why) && (
            <div className="output-block rewrite">
              <div className="output-tag">Tighter Version</div>
              <div className="output-content">{result.rewrite}</div>
              {result.why && (
                <div className="why-note">Why: {result.why}</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
