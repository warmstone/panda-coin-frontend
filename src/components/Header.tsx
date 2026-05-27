'use client'

import { ConnectKitButton } from 'connectkit'

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-gray-800 bg-gray-950/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4">
        <h1 className="text-lg font-semibold tracking-tight text-white">
          Panda Stake
        </h1>
        <ConnectKitButton />
      </div>
    </header>
  )
}
