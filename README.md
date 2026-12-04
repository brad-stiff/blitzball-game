# Blitzball

A desktop Blitzball-inspired match: Besaid Aurochs vs Luca Goers in the sphere. Built with Electron, React, TypeScript, and an HTML canvas — in the same spirit as the prototype in the home-server games tab.

## Play modes

- **Command** — players swim on AI until contact, then you choose Pass, Shoot, or Break
- **Direct** — steer Tidus with WASD / arrow keys; encounters still pause for your call

Press **M** during a match to swap modes. League, scouting, and techs are planned for later.

## Controls

| Input | Action |
| --- | --- |
| WASD / Arrows | Move (Direct mode) |
| 1 / 2 / 3 | Pass / Shoot / Break |
| Enter | Continue from halftime |
| M | Toggle Command ↔ Direct |
| Esc | Back to menu |

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Stack

- Electron + React + TypeScript + Vite (`electron-vite`)
- Top-down sphere match engine in `src/game`
