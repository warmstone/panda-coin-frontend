'use client'

import { useAccount } from 'wagmi'
import { usePools } from '@/hooks/usePools'
import { Header } from '@/components/Header'
import { PoolCard } from '@/components/PoolCard'
import { isSupportedChain } from '@/lib/addresses'

export default function Home() {
  const { isConnected, chainId } = useAccount()
  const { pools, isLoading, error } = usePools()
  const chainSupported = chainId ? isSupportedChain(chainId) : true

  return (
    <div className="min-h-screen bg-gray-950">
      <Header />

      <main className="mx-auto max-w-2xl px-4 py-8">
        {/* Debug info */}
        <div className="mb-4 rounded-lg border border-gray-700 bg-gray-900/50 p-3 text-xs text-gray-400 font-mono">
          chainId: {String(chainId)} | connected: {String(isConnected)} | pools: {pools.length} | loading: {String(isLoading)}
          {error && <span className="text-red-400"> | error: {String(error)}</span>}
        </div>
        {/* Unsupported chain warning */}
        {isConnected && !chainSupported && (
          <div className="mb-6 rounded-xl border border-red-800 bg-red-950/50 p-4 text-center text-sm text-red-400">
            This chain is not supported. Please switch to a supported network.
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-xl bg-gray-900"
              />
            ))}
          </div>
        )}

        {/* Empty */}
        {!isLoading && pools.length === 0 && (
          <div className="py-20 text-center text-gray-500">
            <p className="text-lg">No staking pools yet</p>
            <p className="mt-1 text-sm">
              Check back soon or switch to a different network.
            </p>
          </div>
        )}

        {/* Pool cards */}
        {!isLoading && (
          <div className="space-y-4">
            {pools.map((pool) => (
              <PoolCard key={pool.poolId} pool={pool} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
