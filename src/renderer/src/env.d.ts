/// <reference types="vite/client" />

import type { BlitzballApi } from '../../preload/index'

declare global {
  interface Window {
    api: BlitzballApi
  }
}

export {}
