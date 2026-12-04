import type { TeamDef } from './types'
import { CANVAS } from './types'

export const AUROCHS: TeamDef = {
  id: 1,
  name: 'Besaid Aurochs',
  shortName: 'Aurochs',
  colorPrimary: '#FFCA00',
  colorSecondary: '#1a1a1a',
  players: [
    { id: 1, name: 'Tidus', hp: 132, sp: 60, en: 10, at: 3, pa: 3, bl: 2, sh: 10, ca: 1 },
    { id: 2, name: 'Datto', hp: 90, sp: 60, en: 12, at: 2, pa: 4, bl: 2, sh: 8, ca: 1 },
    { id: 3, name: 'Letty', hp: 95, sp: 60, en: 7, at: 5, pa: 10, bl: 5, sh: 4, ca: 1 },
    { id: 4, name: 'Jassu', hp: 100, sp: 63, en: 7, at: 10, pa: 7, bl: 5, sh: 1, ca: 1 },
    { id: 5, name: 'Botta', hp: 105, sp: 60, en: 3, at: 10, pa: 6, bl: 5, sh: 1, ca: 1 },
    { id: 6, name: 'Keepa', hp: 90, sp: 54, en: 4, at: 2, pa: 2, bl: 4, sh: 1, ca: 5 }
  ],
  lineup: { lf: 1, rf: 2, mf: 3, ld: 4, rd: 5, gl: 6 }
}

export const GOERS: TeamDef = {
  id: 2,
  name: 'Luca Goers',
  shortName: 'Goers',
  colorPrimary: '#F2A5E3',
  colorSecondary: '#555555',
  players: [
    { id: 7, name: 'Bickson', hp: 140, sp: 60, en: 12, at: 3, pa: 5, bl: 2, sh: 12, ca: 1 },
    { id: 8, name: 'Abus', hp: 130, sp: 60, en: 9, at: 3, pa: 4, bl: 1, sh: 13, ca: 1 },
    { id: 9, name: 'Graav', hp: 207, sp: 60, en: 9, at: 8, pa: 13, bl: 8, sh: 8, ca: 2 },
    { id: 10, name: 'Doram', hp: 142, sp: 60, en: 3, at: 9, pa: 7, bl: 5, sh: 1, ca: 1 },
    { id: 11, name: 'Balgerda', hp: 141, sp: 60, en: 5, at: 9, pa: 9, bl: 8, sh: 1, ca: 1 },
    { id: 12, name: 'Raudy', hp: 142, sp: 60, en: 4, at: 2, pa: 2, bl: 4, sh: 1, ca: 8 }
  ],
  lineup: { lf: 7, rf: 8, mf: 9, ld: 10, rd: 11, gl: 12 }
}

/** Starting formations mirrored around sphere center. */
export function startingCoords(teamId: number): Record<string, { x: number; y: number; rotation: number }> {
  const cx = CANVAS.width / 2
  const cy = CANVAS.height / 2
  if (teamId === AUROCHS.id) {
    return {
      lf: { x: cx - 45, y: cy - 70, rotation: 0 },
      rf: { x: cx + 45, y: cy - 70, rotation: 0 },
      mf: { x: cx, y: cy, rotation: 0 },
      ld: { x: cx - 45, y: cy + 70, rotation: 0 },
      rd: { x: cx + 45, y: cy + 70, rotation: 0 },
      gl: { x: cx - CANVAS.radius + 30, y: cy, rotation: 0 }
    }
  }
  return {
    lf: { x: cx - 45, y: cy - 70, rotation: Math.PI },
    rf: { x: cx + 45, y: cy - 70, rotation: Math.PI },
    mf: { x: cx, y: cy, rotation: Math.PI },
    ld: { x: cx - 45, y: cy + 70, rotation: Math.PI },
    rd: { x: cx + 45, y: cy + 70, rotation: Math.PI },
    gl: { x: cx + CANVAS.radius - 30, y: cy, rotation: Math.PI }
  }
}
