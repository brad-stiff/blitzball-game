export type PositionKey = 'lf' | 'rf' | 'mf' | 'ld' | 'rd' | 'gl'

export type PlayMode = 'command' | 'direct'

export type GamePhase =
  | 'playing'
  | 'encounter'
  | 'shot'
  | 'halftime'
  | 'gameOver'

export type EncounterAction = 'pass' | 'shoot' | 'break' | 'auto'

export interface PlayerStats {
  id: number
  name: string
  hp: number
  sp: number
  en: number
  at: number
  pa: number
  bl: number
  sh: number
  ca: number
}

export interface FieldPlayer {
  id: number
  name: string
  teamId: number
  position: PositionKey
  x: number
  y: number
  rotation: number
  hp: number
  maxHp: number
  sp: number
  en: number
  at: number
  pa: number
  bl: number
  sh: number
  ca: number
  hasBall: boolean
}

export interface TeamDef {
  id: number
  name: string
  shortName: string
  colorPrimary: string
  colorSecondary: string
  players: PlayerStats[]
  lineup: Record<PositionKey, number>
}

export interface MatchConfig {
  mode: PlayMode
  controlledPlayerId: number
  halfLengthSeconds: number
}

export interface EncounterState {
  carrierId: number
  tacklerId: number
  options: EncounterAction[]
}

export interface ShotState {
  shooterId: number
  goalieId: number
  power: number
  timer: number
}

export interface MatchSnapshot {
  phase: GamePhase
  mode: PlayMode
  half: 1 | 2
  timeRemaining: number
  scoreHome: number
  scoreAway: number
  ballCarrierId: number | null
  controlledPlayerId: number
  home: TeamDef
  away: TeamDef
  players: FieldPlayer[]
  encounter: EncounterState | null
  shot: ShotState | null
  logs: string[]
  winnerName: string | null
}

export const POSITION_ORDER: PositionKey[] = ['lf', 'rf', 'mf', 'ld', 'rd', 'gl']

export const CANVAS = {
  width: 750,
  height: 500,
  radius: 220,
  goalWidth: 10,
  goalHeight: 50,
  goalGap: 5
} as const
