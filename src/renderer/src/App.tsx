import { useState } from 'react'
import type { PlayMode } from '@game/types'
import { defaultControlledId } from '@game/engine'
import MenuScreen from './screens/MenuScreen'
import MatchScreen from './screens/MatchScreen'

type Screen =
  | { name: 'menu' }
  | { name: 'match'; mode: PlayMode; controlledPlayerId: number }

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'menu' })

  if (screen.name === 'match') {
    return (
      <MatchScreen
        mode={screen.mode}
        controlledPlayerId={screen.controlledPlayerId}
        onExit={() => setScreen({ name: 'menu' })}
      />
    )
  }

  return (
    <MenuScreen
      onStart={(mode) =>
        setScreen({
          name: 'match',
          mode,
          controlledPlayerId: defaultControlledId()
        })
      }
    />
  )
}
