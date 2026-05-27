'use client'

import { useState } from 'react'
import { useAccount, useReadContract, useBalance, useBlockNumber } from 'wagmi'
import { formatTokenAmount, formatBlocksToTime, formatAPR } from '@/lib/format'
import { erc20ABI } from '@/lib/abi'
import { useUserPosition } from '@/hooks/useUserPosition'
import { useStakeToken } from '@/hooks/useStakeToken'
import { StakeForm } from './StakeForm'
import { UnstakeForm } from './UnstakeForm'
import { WithdrawButton } from './WithdrawButton'
import { ClaimButton } from './ClaimButton'
import type { PoolData } from '@/hooks/usePools'

const MAX_UNSTAKE_REQUESTS = 20

interface PoolCardProps {
  pool: PoolData
}

type ActionTab = 'stake' | 'unstake' | null

export function PoolCard({ pool }: PoolCardProps) {
  const { address, chainId } = useAccount()
  const { data: currentBlock } = useBlockNumber({ watch: true })
  const { data: position } = useUserPosition(pool.poolId, address, chainId)
  const { symbol, decimals, isETH } = useStakeToken(pool.stTokenAddress)

  // Get user's balance for the stake token
  const { data: ethBalance } = useBalance({
    address,
    query: { enabled: isETH && !!address },
  })
  const { data: tokenBalance } = useReadContract({
    abi: erc20ABI,
    address: pool.stTokenAddress,
    functionName: 'balanceOf',
    args: [address!],
    query: { enabled: !isETH && !!address && !!pool.stTokenAddress },
  })

  const balance = isETH
    ? (ethBalance?.value ?? 0n)
    : ((tokenBalance as bigint) ?? 0n)

  const [action, setAction] = useState<ActionTab>(null)

  // If block number hasn't loaded yet, assume active (don't prematurely disable)
  const blockLoaded = currentBlock != null
  const isStarted = blockLoaded ? currentBlock >= pool.startBlock : true
  const isEnded = blockLoaded ? currentBlock >= pool.endBlock : false
  const isActive = isStarted && !isEnded && !pool.paused

  const stakeDisabled = blockLoaded && !isActive
  const unstakeDisabled = blockLoaded && !isActive

  const stakeReason = !blockLoaded
    ? null
    : pool.paused
    ? 'Pool is paused'
    : !isStarted
    ? `Not started (current block: ${currentBlock}, start: ${pool.startBlock})`
    : isEnded
    ? `Ended (current block: ${currentBlock}, end: ${pool.endBlock})`
    : null

  const connected = !!address

  const statusBadge = !blockLoaded
    ? { text: 'Loading...', cls: 'bg-gray-600' }
    : pool.paused
    ? { text: 'Paused', cls: 'bg-yellow-600' }
    : isEnded
    ? { text: 'Ended', cls: 'bg-yellow-700' }
    : isStarted
    ? { text: 'Active', cls: 'bg-green-600' }
    : { text: 'Upcoming', cls: 'bg-gray-600' }

  // Estimate unstake request count
  const requestCount =
    position.locked > 0n || position.withdrawable > 0n ? 1 : 0
  const maxRequests = requestCount >= MAX_UNSTAKE_REQUESTS

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
      {/* Pool summary */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-white">
              Pool #{pool.poolId} &mdash; {symbol}
            </h3>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white ${statusBadge.cls}`}
            >
              {statusBadge.text}
            </span>
          </div>
          <div className="mt-1 flex gap-4 text-xs text-gray-400">
            <span>APR: {formatAPR(pool.rewardRate)}</span>
            <span title="PDC per block per staked token">Rate: {formatTokenAmount(pool.rewardRate, 18)}</span>
            <span>Lock: {formatBlocksToTime(pool.lockBlocks)}</span>
            <span>
              TVL: {formatTokenAmount(pool.stTokenAmount, decimals)} {symbol}
            </span>
          </div>
        </div>
      </div>

      {/* User position */}
      {connected && (
        <div className="mb-4 grid grid-cols-4 gap-3 rounded-lg bg-gray-950 p-3">
          <div>
            <div className="text-[10px] uppercase tracking-wide text-gray-500">
              Staked
            </div>
            <div className="text-sm font-medium text-white">
              {formatTokenAmount(position.staked, decimals)}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-gray-500">
              Rewards
            </div>
            <div className="text-sm font-medium text-purple-400">
              {formatTokenAmount(position.pending, 18)} PDC
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-gray-500">
              Locked
            </div>
            <div className="text-sm font-medium text-orange-400">
              {formatTokenAmount(position.locked, decimals)}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-gray-500">
              Ready
            </div>
            <div className="text-sm font-medium text-green-400">
              {formatTokenAmount(position.withdrawable, decimals)}
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="space-y-3">
        {connected ? (
          <>
            {/* Disabled reason */}
            {stakeDisabled && stakeReason && (
              <div className="rounded-lg bg-gray-950 px-3 py-2 text-xs text-yellow-400">
                {stakeReason}
              </div>
            )}

            {/* Stake / Unstake toggle */}
            <div className="flex gap-2">
              <button
                onClick={() =>
                  setAction(action === 'stake' ? null : 'stake')
                }
                disabled={stakeDisabled}
                title={
                  pool.paused
                    ? 'Pool paused'
                    : !isStarted
                    ? 'Staking has not started'
                    : isEnded
                    ? 'Staking has ended'
                    : ''
                }
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-colors ${
                  action === 'stake'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                Stake
              </button>
              <button
                onClick={() =>
                  setAction(action === 'unstake' ? null : 'unstake')
                }
                disabled={unstakeDisabled}
                title={
                  pool.paused
                    ? 'Pool paused'
                    : !isStarted
                    ? 'Staking has not started'
                    : isEnded
                    ? 'Staking has ended'
                    : ''
                }
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-colors ${
                  action === 'unstake'
                    ? 'bg-orange-600 text-white'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                Unstake
              </button>
            </div>

            {/* Inline forms */}
            {action === 'stake' && (
              <StakeForm
                pool={pool}
                balance={balance}
                decimals={decimals}
                isETH={isETH}
                isActive={isActive}
                onSuccess={() => setAction(null)}
              />
            )}
            {action === 'unstake' && (
              <UnstakeForm
                poolId={pool.poolId}
                position={position}
                decimals={decimals}
                isActive={isActive}
                maxRequests={maxRequests}
                onSuccess={() => setAction(null)}
              />
            )}

            {/* Withdraw + Claim row */}
            <div className="space-y-2 border-t border-gray-800 pt-2">
              <WithdrawButton
                poolId={pool.poolId}
                amount={position.withdrawable}
                decimals={decimals}
                onSuccess={() => {}}
              />
              <ClaimButton
                poolId={pool.poolId}
                amount={position.pending}
                onSuccess={() => {}}
              />
            </div>
          </>
        ) : (
          <div className="rounded-lg bg-gray-950 py-4 text-center text-sm text-gray-500">
            Connect your wallet to get started
          </div>
        )}
      </div>
    </div>
  )
}
