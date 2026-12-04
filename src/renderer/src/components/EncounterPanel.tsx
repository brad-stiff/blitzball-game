import type { EncounterAction, FieldPlayer, MatchSnapshot } from '@game/types'

type Props = {
  snap: MatchSnapshot
  onChoose: (action: EncounterAction) => void
}

function nameOf(players: FieldPlayer[], id: number): string {
  return players.find((p) => p.id === id)?.name ?? 'Unknown'
}

export default function EncounterPanel({ snap, onChoose }: Props) {
  if (snap.phase !== 'encounter' || !snap.encounter) return null

  const carrier = nameOf(snap.players, snap.encounter.carrierId)
  const tackler = nameOf(snap.players, snap.encounter.tacklerId)
  const homeControls =
    snap.players.find((p) => p.id === snap.encounter!.carrierId)?.teamId === snap.home.id

  return (
    <div className="encounter-overlay">
      <div className="encounter-card">
        <p className="encounter-kicker">Encounter</p>
        <h3>
          {tackler} vs {carrier}
        </h3>
        {homeControls ? (
          <div className="encounter-actions">
            <button type="button" onClick={() => onChoose('pass')}>
              Pass
            </button>
            <button type="button" onClick={() => onChoose('shoot')}>
              Shoot
            </button>
            <button type="button" onClick={() => onChoose('break')}>
              Break
            </button>
          </div>
        ) : (
          <p className="encounter-wait">Rival AI is choosing…</p>
        )}
      </div>
    </div>
  )
}
