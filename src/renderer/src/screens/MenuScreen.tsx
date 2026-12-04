import { useState } from 'react'
import type { PlayMode } from '@game/types'

type Props = {
  onStart: (mode: PlayMode) => void
}

export default function MenuScreen({ onStart }: Props) {
  const [mode, setMode] = useState<PlayMode>('command')

  return (
    <div className="menu">
      <div className="menu-glow" aria-hidden />
      <div className="menu-panel">
        <p className="menu-kicker">Underwater sphere sport</p>
        <h1 className="menu-title">Blitzball</h1>
        <p className="menu-copy">
          Besaid Aurochs vs Luca Goers. Swim, clash, pass, and shoot — your first full
          match, with two ways to play.
        </p>

        <div className="mode-picker" role="radiogroup" aria-label="Play mode">
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'command'}
            className={mode === 'command' ? 'mode-card active' : 'mode-card'}
            onClick={() => setMode('command')}
          >
            <span className="mode-name">Command</span>
            <span className="mode-desc">
              Auto-swim until contact. Then pick Pass, Shoot, or Break — classic feel.
            </span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'direct'}
            className={mode === 'direct' ? 'mode-card active' : 'mode-card'}
            onClick={() => setMode('direct')}
          >
            <span className="mode-name">Direct</span>
            <span className="mode-desc">
              Steer Tidus with WASD / arrows. Encounters still pause for your call.
            </span>
          </button>
        </div>

        <button type="button" className="primary-btn" onClick={() => onStart(mode)}>
          Start Match
        </button>

        <p className="menu-note">League, scouting, and techs come later.</p>
      </div>
    </div>
  )
}
