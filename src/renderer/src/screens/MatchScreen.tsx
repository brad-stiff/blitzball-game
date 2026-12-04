import { useEffect, useRef, useState } from 'react'
import { MatchEngine, formatClock } from '@game/engine'
import { renderMatch } from '@game/render'
import { CANVAS, type EncounterAction, type MatchSnapshot, type PlayMode } from '@game/types'
import RosterTable from '../components/RosterTable'
import EventLog from '../components/EventLog'
import EncounterPanel from '../components/EncounterPanel'

type Props = {
  mode: PlayMode
  controlledPlayerId: number
  onExit: () => void
}

export default function MatchScreen({ mode, controlledPlayerId, onExit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<MatchEngine | null>(null)
  const [snap, setSnap] = useState<MatchSnapshot | null>(null)
  const aiTimerRef = useRef<number | null>(null)

  useEffect(() => {
    const engine = new MatchEngine({
      mode,
      controlledPlayerId,
      halfLengthSeconds: 180
    })
    engineRef.current = engine
    setSnap(engine.getSnapshot())

    let frame = 0
    let last = performance.now()

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      engine.update(dt)
      const next = engine.getSnapshot()
      setSnap(next)

      const ctx = canvasRef.current?.getContext('2d')
      if (ctx) renderMatch(ctx, next)

      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current)
    }
  }, [mode, controlledPlayerId])

  // Auto-resolve AI encounters
  useEffect(() => {
    if (!snap || snap.phase !== 'encounter' || !snap.encounter || !engineRef.current) return
    const carrier = snap.players.find((p) => p.id === snap.encounter!.carrierId)
    if (!carrier || carrier.teamId === snap.home.id) return

    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current)
    aiTimerRef.current = window.setTimeout(() => {
      engineRef.current?.chooseEncounter('auto')
    }, 700)
  }, [snap?.phase, snap?.encounter?.carrierId, snap?.encounter?.tacklerId])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current
      if (!engine) return

      if (e.key === 'Escape') {
        onExit()
        return
      }

      if (e.key === 'Enter' && engine.getSnapshot().phase === 'halftime') {
        engine.continueFromHalftime()
        return
      }

      if (e.key === 'm' || e.key === 'M') {
        const current = engine.getSnapshot().mode
        engine.setMode(current === 'command' ? 'direct' : 'command')
        return
      }

      const map: Record<string, 'up' | 'down' | 'left' | 'right'> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        W: 'up',
        s: 'down',
        S: 'down',
        a: 'left',
        A: 'left',
        d: 'right',
        D: 'right'
      }
      const dir = map[e.key]
      if (dir) {
        e.preventDefault()
        engine.setInput({ [dir]: true })
      }

      if (engine.getSnapshot().phase === 'encounter') {
        if (e.key === '1') engine.chooseEncounter('pass')
        if (e.key === '2') engine.chooseEncounter('shoot')
        if (e.key === '3') engine.chooseEncounter('break')
      }
    }

    const handleUp = (e: KeyboardEvent) => {
      const engine = engineRef.current
      if (!engine) return
      const map: Record<string, 'up' | 'down' | 'left' | 'right'> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        W: 'up',
        s: 'down',
        S: 'down',
        a: 'left',
        A: 'left',
        d: 'right',
        D: 'right'
      }
      const dir = map[e.key]
      if (dir) {
        e.preventDefault()
        engine.setInput({ [dir]: false })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', handleUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', handleUp)
    }
  }, [onExit])

  const choose = (action: EncounterAction) => {
    engineRef.current?.chooseEncounter(action)
  }

  if (!snap) return <div className="match loading">Loading sphere…</div>

  return (
    <div className="match">
      <header className="match-top">
        <button type="button" className="ghost-btn" onClick={onExit}>
          Menu
        </button>
        <div className="scoreboard">
          <span className="team-score home">{snap.home.shortName}</span>
          <span className="score-nums">
            {snap.scoreHome} – {snap.scoreAway}
          </span>
          <span className="team-score away">{snap.away.shortName}</span>
        </div>
        <div className="match-meta">
          <span>
            Half {snap.half} · {formatClock(snap.timeRemaining)}
          </span>
          <span className="mode-pill">{snap.mode === 'command' ? 'Command' : 'Direct'}</span>
        </div>
      </header>

      <div className="match-stage">
        <canvas
          ref={canvasRef}
          width={CANVAS.width}
          height={CANVAS.height}
          className="sphere-canvas"
        />
        <EncounterPanel snap={snap} onChoose={choose} />

        {snap.phase === 'halftime' && (
          <div className="banner-overlay">
            <div className="banner-card">
              <h3>Halftime</h3>
              <p>
                {snap.scoreHome} – {snap.scoreAway}
              </p>
              <button
                type="button"
                className="primary-btn"
                onClick={() => engineRef.current?.continueFromHalftime()}
              >
                Start Second Half
              </button>
            </div>
          </div>
        )}

        {snap.phase === 'gameOver' && (
          <div className="banner-overlay">
            <div className="banner-card">
              <h3>Final</h3>
              <p>
                {snap.scoreHome} – {snap.scoreAway}
              </p>
              <p className="banner-winner">
                {snap.winnerName === 'Draw' ? 'Draw game' : `${snap.winnerName} win`}
              </p>
              <button type="button" className="primary-btn" onClick={onExit}>
                Back to Menu
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="match-bottom">
        <RosterTable
          team={snap.home}
          players={snap.players}
          accent="home"
          ballCarrierId={snap.ballCarrierId}
        />
        <div className="center-col">
          <div className="help-line">
            {snap.mode === 'direct'
              ? 'WASD / arrows move · 1 Pass · 2 Shoot · 3 Break · M swap mode · Esc menu'
              : '1 Pass · 2 Shoot · 3 Break on contact · M swap mode · Esc menu'}
          </div>
          <EventLog logs={snap.logs} />
        </div>
        <RosterTable
          team={snap.away}
          players={snap.players}
          accent="away"
          ballCarrierId={snap.ballCarrierId}
        />
      </div>
    </div>
  )
}
