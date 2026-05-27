import type { Metadata } from 'next'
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
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-950 text-gray-100 antialiased">
        <Web3Provider>{children}</Web3Provider>
      </body>
    </html>
  )
}
