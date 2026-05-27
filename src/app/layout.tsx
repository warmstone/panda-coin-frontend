import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { cookieToInitialState } from 'wagmi'
import { config } from '@/lib/config'
import { Web3Provider } from '@/components/Web3Provider'
import './globals.css'

export const metadata: Metadata = {
  title: 'Panda Stake',
  description: 'Stake tokens and earn PandaCoin rewards',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const initialState = cookieToInitialState(
    config,
    headers().get('cookie') ?? undefined
  )

  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-950 text-gray-100 antialiased">
        <Web3Provider initialState={initialState}>{children}</Web3Provider>
      </body>
    </html>
  )
}
