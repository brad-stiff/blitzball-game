import { AUROCHS, GOERS, startingCoords } from './teams'
import {
  CANVAS,
  POSITION_ORDER,
  type EncounterAction,
  type FieldPlayer,
  type MatchConfig,
  type MatchSnapshot,
  type PlayMode,
  type PositionKey,
  type TeamDef
} from './types'

const PLAYER_RADIUS = 12
const COLLISION_DIST = 26
const GOAL_ZONE = 55
const SHOT_RESOLVE_MS = 900

function clampToSphere(x: number, y: number): { x: number; y: number } {
  const cx = CANVAS.width / 2
  const cy = CANVAS.height / 2
  const dx = x - cx
  const dy = y - cy
  const dist = Math.hypot(dx, dy)
  if (dist <= CANVAS.radius - PLAYER_RADIUS) return { x, y }
  const ratio = (CANVAS.radius - PLAYER_RADIUS) / dist
  return { x: cx + dx * ratio, y: cy + dy * ratio }
}

function angleTo(fromX: number, fromY: number, toX: number, toY: number): number {
  return Math.atan2(toY - fromY, toX - fromX)
}

function roll(stat: number, variance = 4): number {
  return stat + (Math.random() * variance * 2 - variance)
}

function buildRoster(team: TeamDef, offsetX: number): FieldPlayer[] {
  const coords = startingCoords(team.id)
  return POSITION_ORDER.map((pos) => {
    const stats = team.players.find((p) => p.id === team.lineup[pos])!
    const spot = coords[pos]
    return {
      id: stats.id,
      name: stats.name,
      teamId: team.id,
      position: pos,
      x: spot.x + offsetX,
      y: spot.y,
      rotation: spot.rotation,
      hp: stats.hp,
      maxHp: stats.hp,
      sp: stats.sp,
      en: stats.en,
      at: stats.at,
      pa: stats.pa,
      bl: stats.bl,
      sh: stats.sh,
      ca: stats.ca,
      hasBall: false
    }
  })
}

export class MatchEngine {
  private mode: PlayMode
  private half: 1 | 2 = 1
  private timeRemaining: number
  private halfLength: number
  private scoreHome = 0
  private scoreAway = 0
  private phase: MatchSnapshot['phase'] = 'playing'
  private home = AUROCHS
  private away = GOERS
  private players: FieldPlayer[] = []
  private ballCarrierId: number | null = null
  private controlledPlayerId: number
  private encounter: MatchSnapshot['encounter'] = null
  private shot: MatchSnapshot['shot'] = null
  private logs: string[] = []
  private winnerName: string | null = null
  private input = { up: false, down: false, left: false, right: false }
  private timerAcc = 0
  private kickoffTeamId: number

  constructor(config: MatchConfig) {
    this.mode = config.mode
    this.halfLength = config.halfLengthSeconds
    this.timeRemaining = config.halfLengthSeconds
    this.controlledPlayerId = config.controlledPlayerId
    this.kickoffTeamId = Math.random() < 0.5 ? this.home.id : this.away.id
    this.resetFormation(this.kickoffTeamId)
    this.pushLog(
      `${this.teamById(this.kickoffTeamId).shortName} win the swim-up. Mode: ${this.mode}.`
    )
  }

  getSnapshot(): MatchSnapshot {
    return {
      phase: this.phase,
      mode: this.mode,
      half: this.half,
      timeRemaining: Math.max(0, Math.ceil(this.timeRemaining)),
      scoreHome: this.scoreHome,
      scoreAway: this.scoreAway,
      ballCarrierId: this.ballCarrierId,
      controlledPlayerId: this.controlledPlayerId,
      home: this.home,
      away: this.away,
      players: this.players.map((p) => ({ ...p })),
      encounter: this.encounter ? { ...this.encounter, options: [...this.encounter.options] } : null,
      shot: this.shot ? { ...this.shot } : null,
      logs: [...this.logs],
      winnerName: this.winnerName
    }
  }

  setMode(mode: PlayMode): void {
    this.mode = mode
    this.pushLog(`Switched to ${mode === 'command' ? 'Command' : 'Direct'} control.`)
  }

  setControlledPlayer(id: number): void {
    if (this.players.some((p) => p.id === id && p.teamId === this.home.id && p.position !== 'gl')) {
      this.controlledPlayerId = id
    }
  }

  setInput(partial: Partial<typeof this.input>): void {
    Object.assign(this.input, partial)
  }

  chooseEncounter(action: EncounterAction): void {
    if (this.phase !== 'encounter' || !this.encounter) return
    if (action === 'auto') {
      const opts = this.encounter.options.filter((o) => o !== 'auto')
      action = opts[Math.floor(Math.random() * opts.length)] ?? 'break'
    }
    this.resolveEncounter(action)
  }

  update(dt: number): void {
    if (this.phase === 'gameOver' || this.phase === 'halftime') return

    if (this.phase === 'shot' && this.shot) {
      this.shot.timer -= dt
      if (this.shot.timer <= 0) this.finishShot()
      return
    }

    if (this.phase === 'encounter') return

    this.timerAcc += dt
    while (this.timerAcc >= 1) {
      this.timerAcc -= 1
      this.timeRemaining -= 1
      if (this.timeRemaining <= 0) {
        this.endHalf()
        return
      }
    }

    this.movePlayers(dt)
    this.checkGoal()
    if (this.phase === 'playing') this.checkEncounters()
  }

  continueFromHalftime(): void {
    if (this.phase !== 'halftime') return
    this.half = 2
    this.timeRemaining = this.halfLength
    this.phase = 'playing'
    const other = this.kickoffTeamId === this.home.id ? this.away.id : this.home.id
    this.resetFormation(other)
    this.pushLog('Second half underway.')
  }

  private teamById(id: number): TeamDef {
    return id === this.home.id ? this.home : this.away
  }

  private playerById(id: number): FieldPlayer | undefined {
    return this.players.find((p) => p.id === id)
  }

  private pushLog(message: string): void {
    this.logs.unshift(message)
    if (this.logs.length > 40) this.logs.length = 40
  }

  private clearBallFlags(): void {
    for (const p of this.players) p.hasBall = false
  }

  private giveBall(id: number): void {
    this.clearBallFlags()
    const p = this.playerById(id)
    if (!p) return
    p.hasBall = true
    this.ballCarrierId = id
  }

  private resetFormation(kickoffTeamId: number): void {
    const homeOffset = -70
    const awayOffset = 70
    this.players = [
      ...buildRoster(this.home, homeOffset),
      ...buildRoster(this.away, awayOffset)
    ]
    // Nudge midfielders to opposite sides of center for kickoff clarity
    const homeMf = this.players.find((p) => p.teamId === this.home.id && p.position === 'mf')!
    const awayMf = this.players.find((p) => p.teamId === this.away.id && p.position === 'mf')!
    homeMf.x = CANVAS.width / 2 - 40
    awayMf.x = CANVAS.width / 2 + 40
    const kickMf =
      kickoffTeamId === this.home.id ? homeMf : awayMf
    this.giveBall(kickMf.id)
    this.encounter = null
    this.shot = null
    this.phase = 'playing'
  }

  private attackGoalX(teamId: number): number {
    return teamId === this.home.id ? CANVAS.width - GOAL_ZONE : GOAL_ZONE
  }

  private movePlayers(dt: number): void {
    const carrier = this.ballCarrierId ? this.playerById(this.ballCarrierId) : null
    const speedScale = dt * 60

    for (const p of this.players) {
      if (p.position === 'gl') {
        this.keepGoalie(p)
        continue
      }

      const isControlled =
        this.mode === 'direct' && p.id === this.controlledPlayerId && p.teamId === this.home.id

      if (isControlled) {
        this.moveControlled(p, speedScale)
        continue
      }

      const hasBall = carrier?.id === p.id
      const sameTeamAsBall = carrier ? carrier.teamId === p.teamId : false
      let tx = p.x
      let ty = p.y

      if (hasBall) {
        tx = this.attackGoalX(p.teamId)
        ty = CANVAS.height / 2 + Math.sin(performance.now() / 700 + p.id) * 40
      } else if (sameTeamAsBall && carrier) {
        // Support lanes toward the goal
        const lane = p.position === 'lf' || p.position === 'ld' ? -50 : 50
        tx = carrier.x + (p.teamId === this.home.id ? 55 : -55)
        ty = carrier.y + lane
      } else if (carrier) {
        // Mark ball carrier / cut lane
        const aggression = p.position.startsWith('l') || p.position.startsWith('r') ? 0.85 : 1
        tx = carrier.x
        ty = carrier.y
        const approach = aggression
        tx = p.x + (tx - p.x) * approach
        ty = p.y + (ty - p.y) * approach
      }

      this.steerToward(p, tx, ty, this.moveSpeed(p) * speedScale)
    }

    this.separatePlayers()
  }

  private moveSpeed(p: FieldPlayer): number {
    const base = 1.4 + p.sp / 55
    return p.hasBall ? base * 0.92 : base
  }

  private moveControlled(p: FieldPlayer, speedScale: number): void {
    let dx = 0
    let dy = 0
    if (this.input.left) dx -= 1
    if (this.input.right) dx += 1
    if (this.input.up) dy -= 1
    if (this.input.down) dy += 1
    if (dx === 0 && dy === 0) return
    const len = Math.hypot(dx, dy) || 1
    const speed = this.moveSpeed(p) * speedScale * 1.15
    const next = clampToSphere(p.x + (dx / len) * speed, p.y + (dy / len) * speed)
    p.rotation = angleTo(p.x, p.y, next.x, next.y)
    p.x = next.x
    p.y = next.y
  }

  private steerToward(p: FieldPlayer, tx: number, ty: number, speed: number): void {
    const dx = tx - p.x
    const dy = ty - p.y
    const dist = Math.hypot(dx, dy)
    if (dist < 4) return
    p.rotation = angleTo(p.x, p.y, tx, ty)
    const next = clampToSphere(p.x + (dx / dist) * speed, p.y + (dy / dist) * speed)
    p.x = next.x
    p.y = next.y
  }

  private keepGoalie(p: FieldPlayer): void {
    const homeSide = p.teamId === this.home.id
    const anchorX = homeSide
      ? CANVAS.width / 2 - CANVAS.radius + 28
      : CANVAS.width / 2 + CANVAS.radius - 28
    const carrier = this.ballCarrierId ? this.playerById(this.ballCarrierId) : null
    const ty = carrier ? CANVAS.height / 2 + (carrier.y - CANVAS.height / 2) * 0.35 : CANVAS.height / 2
    const next = clampToSphere(anchorX, ty)
    p.x = next.x
    p.y = next.y
    p.rotation = homeSide ? 0 : Math.PI
  }

  private separatePlayers(): void {
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i]
        const b = this.players[j]
        if (a.position === 'gl' || b.position === 'gl') continue
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.hypot(dx, dy)
        if (dist > 0 && dist < COLLISION_DIST) {
          const push = (COLLISION_DIST - dist) / 2
          const nx = dx / dist
          const ny = dy / dist
          const aNext = clampToSphere(a.x - nx * push, a.y - ny * push)
          const bNext = clampToSphere(b.x + nx * push, b.y + ny * push)
          a.x = aNext.x
          a.y = aNext.y
          b.x = bNext.x
          b.y = bNext.y
        }
      }
    }
  }

  private checkGoal(): void {
    const carrier = this.ballCarrierId ? this.playerById(this.ballCarrierId) : null
    if (!carrier || carrier.position === 'gl') return

    const scoringHome = carrier.teamId === this.home.id && carrier.x >= CANVAS.width - GOAL_ZONE
    const scoringAway = carrier.teamId === this.away.id && carrier.x <= GOAL_ZONE
    if (!scoringHome && !scoringAway) return

    // Entering the crease triggers a shot vs goalie instead of auto-goal
    const goalie = this.players.find(
      (p) => p.position === 'gl' && p.teamId !== carrier.teamId
    )
    if (!goalie) return
    this.beginShot(carrier, goalie)
  }

  private beginShot(shooter: FieldPlayer, goalie: FieldPlayer): void {
    this.phase = 'shot'
    this.shot = {
      shooterId: shooter.id,
      goalieId: goalie.id,
      power: roll(shooter.sh, 5),
      timer: SHOT_RESOLVE_MS / 1000
    }
    this.pushLog(`${shooter.name} winds up a shot on ${goalie.name}!`)
  }

  private finishShot(): void {
    if (!this.shot) return
    const shooter = this.playerById(this.shot.shooterId)
    const goalie = this.playerById(this.shot.goalieId)
    if (!shooter || !goalie) {
      this.shot = null
      this.phase = 'playing'
      return
    }

    const save = roll(goalie.ca + goalie.bl * 0.35, 4)
    if (this.shot.power > save) {
      if (shooter.teamId === this.home.id) this.scoreHome += 1
      else this.scoreAway += 1
      this.pushLog(`GOAL! ${shooter.name} beats ${goalie.name}. ${this.scoreHome}-${this.scoreAway}`)
      const otherTeam = shooter.teamId === this.home.id ? this.away.id : this.home.id
      this.resetFormation(otherTeam)
    } else {
      this.pushLog(`${goalie.name} snags the shot!`)
      this.giveBall(goalie.id)
      // Goalie quickly distributes to a defender
      const outlet = this.players.find(
        (p) => p.teamId === goalie.teamId && (p.position === 'ld' || p.position === 'rd')
      )
      if (outlet) {
        this.giveBall(outlet.id)
        this.pushLog(`${goalie.name} outlets to ${outlet.name}.`)
      }
      this.phase = 'playing'
    }
    this.shot = null
  }

  private checkEncounters(): void {
    const carrier = this.ballCarrierId ? this.playerById(this.ballCarrierId) : null
    if (!carrier) return

    for (const other of this.players) {
      if (other.id === carrier.id) continue
      if (other.teamId === carrier.teamId) continue
      if (other.position === 'gl') continue
      const dist = Math.hypot(other.x - carrier.x, other.y - carrier.y)
      if (dist < COLLISION_DIST) {
        this.startEncounter(carrier, other)
        return
      }
    }
  }

  private startEncounter(carrier: FieldPlayer, tackler: FieldPlayer): void {
    this.phase = 'encounter'
    const options: EncounterAction[] = ['pass', 'shoot', 'break']
    this.encounter = {
      carrierId: carrier.id,
      tacklerId: tackler.id,
      options
    }
    this.pushLog(`${tackler.name} engages ${carrier.name}!`)

    // Away AI auto-resolves shortly via UI timer; home command waits for input.
    // Direct mode also waits so player can pick, unless it's an AI carrier.
    if (carrier.teamId !== this.home.id) {
      // AI carrier chooses after a beat in update via chooseEncounter from UI
      // Mark with auto preference handled by MatchScreen timer
    }
  }

  private resolveEncounter(action: EncounterAction): void {
    if (!this.encounter) return
    const carrier = this.playerById(this.encounter.carrierId)
    const tackler = this.playerById(this.encounter.tacklerId)
    this.encounter = null
    if (!carrier || !tackler) {
      this.phase = 'playing'
      return
    }

    if (action === 'pass') {
      this.tryPass(carrier, tackler)
    } else if (action === 'shoot') {
      const goalie = this.players.find((p) => p.position === 'gl' && p.teamId !== carrier.teamId)
      if (goalie) this.beginShot(carrier, goalie)
      else this.phase = 'playing'
    } else {
      this.tryBreak(carrier, tackler)
    }
  }

  private tryPass(carrier: FieldPlayer, tackler: FieldPlayer): void {
    const mates = this.players.filter(
      (p) => p.teamId === carrier.teamId && p.id !== carrier.id && p.position !== 'gl'
    )
    mates.sort(
      (a, b) =>
        Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y)
    )
    const target = mates[0]
    if (!target) {
      this.tryBreak(carrier, tackler)
      return
    }

    const passRoll = roll(carrier.pa, 5)
    const intercept = roll(tackler.at * 0.6 + tackler.bl * 0.4, 4)
    if (passRoll >= intercept) {
      this.giveBall(target.id)
      this.pushLog(`${carrier.name} threads a pass to ${target.name}.`)
      // Nudge receiver slightly ahead
      const goalX = this.attackGoalX(target.teamId)
      target.x = clampToSphere(target.x + (goalX > target.x ? 12 : -12), target.y).x
    } else {
      this.giveBall(tackler.id)
      this.pushLog(`${tackler.name} tips the pass away!`)
    }
    this.phase = 'playing'
  }

  private tryBreak(carrier: FieldPlayer, tackler: FieldPlayer): void {
    const breakRoll = roll(carrier.en, 5)
    const tackleRoll = roll(tackler.at, 5)
    if (breakRoll >= tackleRoll) {
      carrier.hp = Math.max(1, carrier.hp - Math.floor(tackleRoll * 0.35))
      this.pushLog(`${carrier.name} breaks through ${tackler.name}!`)
      // Knock tackler back
      const ang = angleTo(carrier.x, carrier.y, tackler.x, tackler.y)
      const pushed = clampToSphere(
        tackler.x + Math.cos(ang) * 28,
        tackler.y + Math.sin(ang) * 28
      )
      tackler.x = pushed.x
      tackler.y = pushed.y
      this.phase = 'playing'
    } else {
      carrier.hp = Math.max(1, carrier.hp - Math.floor(tackleRoll * 0.55))
      this.giveBall(tackler.id)
      this.pushLog(`${tackler.name} strips ${carrier.name}!`)
      this.phase = 'playing'
    }
  }

  private endHalf(): void {
    if (this.half === 1) {
      this.phase = 'halftime'
      this.pushLog('Halftime whistle.')
      return
    }
    this.phase = 'gameOver'
    if (this.scoreHome > this.scoreAway) this.winnerName = this.home.name
    else if (this.scoreAway > this.scoreHome) this.winnerName = this.away.name
    else this.winnerName = 'Draw'
    this.pushLog(
      this.winnerName === 'Draw'
        ? `Final: ${this.scoreHome}-${this.scoreAway}. Draw.`
        : `Final: ${this.scoreHome}-${this.scoreAway}. ${this.winnerName} win!`
    )
  }
}

export function defaultControlledId(): number {
  return AUROCHS.lineup.lf
}

export function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function playerAtPosition(team: TeamDef, players: FieldPlayer[], pos: PositionKey): FieldPlayer | undefined {
  const id = team.lineup[pos]
  return players.find((p) => p.id === id)
}
