import { POSITION_ORDER, type FieldPlayer, type TeamDef } from '@game/types'
import { playerAtPosition } from '@game/engine'

type Props = {
  team: TeamDef
  players: FieldPlayer[]
  accent: 'home' | 'away'
  ballCarrierId: number | null
}

export default function RosterTable({ team, players, accent, ballCarrierId }: Props) {
  return (
    <div className={`roster roster-${accent}`}>
      <h2 style={{ color: team.colorPrimary }}>{team.name}</h2>
      <table>
        <thead>
          <tr>
            <th>Pos</th>
            <th>Name</th>
            <th>HP</th>
            <th>SP</th>
            <th>EN</th>
            <th>AT</th>
            <th>PA</th>
            <th>BL</th>
            <th>SH</th>
            <th>CA</th>
          </tr>
        </thead>
        <tbody>
          {POSITION_ORDER.map((pos) => {
            const player = playerAtPosition(team, players, pos)
            if (!player) return null
            const hasBall = player.id === ballCarrierId
            return (
              <tr key={pos} className={hasBall ? 'has-ball' : undefined}>
                <td>{pos.toUpperCase()}</td>
                <td>{player.name}{hasBall ? ' ●' : ''}</td>
                <td>{Math.round(player.hp)}</td>
                <td>{player.sp}</td>
                <td>{player.en}</td>
                <td>{player.at}</td>
                <td>{player.pa}</td>
                <td>{player.bl}</td>
                <td>{player.sh}</td>
                <td>{player.ca}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
