import { CANVAS, type FieldPlayer, type MatchSnapshot, type TeamDef } from './types'

function drawSphere(ctx: CanvasRenderingContext2D): void {
  const cx = CANVAS.width / 2
  const cy = CANVAS.height / 2

  const water = ctx.createRadialGradient(cx - 40, cy - 50, 40, cx, cy, CANVAS.radius)
  water.addColorStop(0, '#6aa4b0')
  water.addColorStop(0.55, '#4E818E')
  water.addColorStop(1, '#2f5a66')
  ctx.beginPath()
  ctx.arc(cx, cy, CANVAS.radius, 0, Math.PI * 2)
  ctx.fillStyle = water
  ctx.fill()

  ctx.strokeStyle = 'rgba(255,255,255,0.18)'
  ctx.lineWidth = 2
  ctx.stroke()

  // Soft inner rings
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  ctx.lineWidth = 1
  for (const r of [CANVAS.radius * 0.35, CANVAS.radius * 0.65]) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.fillStyle = '#3d6d78'
  ctx.fillRect(
    cx - CANVAS.radius - CANVAS.goalGap - CANVAS.goalWidth,
    cy - CANVAS.goalHeight / 2,
    CANVAS.goalWidth,
    CANVAS.goalHeight
  )
  ctx.fillRect(
    cx + CANVAS.radius + CANVAS.goalGap,
    cy - CANVAS.goalHeight / 2,
    CANVAS.goalWidth,
    CANVAS.goalHeight
  )
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: FieldPlayer,
  team: TeamDef,
  controlledId: number
): void {
  const size = player.position === 'gl' ? 10 : 12
  ctx.save()
  ctx.translate(player.x, player.y)
  ctx.rotate(player.rotation)

  ctx.fillStyle = team.colorPrimary
  ctx.strokeStyle = team.colorSecondary
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(size, 0)
  ctx.lineTo(-size / 2, -size / 2)
  ctx.lineTo(-size / 2, size / 2)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  if (player.hasBall) {
    ctx.beginPath()
    ctx.arc(0, 0, size + 8, 0, Math.PI * 2)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.stroke()
  }

  if (player.id === controlledId) {
    ctx.beginPath()
    ctx.arc(0, 0, size + 12, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(255, 209, 61, 0.85)'
    ctx.lineWidth = 2
    ctx.setLineDash([4, 3])
    ctx.stroke()
    ctx.setLineDash([])
  }

  ctx.restore()

  ctx.fillStyle = 'rgba(0,0,0,0.45)'
  ctx.font = '10px "Segoe UI", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(player.name, player.x, player.y + size + 14)
}

export function renderMatch(ctx: CanvasRenderingContext2D, snap: MatchSnapshot): void {
  ctx.clearRect(0, 0, CANVAS.width, CANVAS.height)

  // Backdrop
  ctx.fillStyle = '#1c2126'
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height)

  // Subtle grid
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'
  ctx.lineWidth = 1
  const cell = 175
  const ox = (CANVAS.width % cell) / 2
  const oy = (CANVAS.height % cell) / 2
  for (let x = ox; x <= CANVAS.width; x += cell) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, CANVAS.height)
    ctx.stroke()
  }
  for (let y = oy; y <= CANVAS.height; y += cell) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(CANVAS.width, y)
    ctx.stroke()
  }

  drawSphere(ctx)

  const teamFor = (teamId: number): TeamDef =>
    teamId === snap.home.id ? snap.home : snap.away

  for (const p of snap.players) {
    drawPlayer(ctx, p, teamFor(p.teamId), snap.mode === 'direct' ? snap.controlledPlayerId : -1)
  }

  if (snap.phase === 'shot' && snap.shot) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 22px "Segoe UI", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('SHOT!', CANVAS.width / 2, CANVAS.height / 2)
  }
}
