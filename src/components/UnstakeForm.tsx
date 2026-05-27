'use client'

import { useState } from 'react'
import { useWriteContract, useAccount } from 'wagmi'
import { pandaCoinStakeABI } from '@/lib/abi'
import { getContractAddress } from '@/lib/addresses'
import { formatTokenAmount } from '@/lib/format'
import type { UserPosition } from '@/hooks/useUserPosition'

interface UnstakeFormProps {
  poolId: number
  position: UserPosition
  decimals: number
  isActive: boolean
  maxRequests: boolean
  onSuccess: () => void
}

export function UnstakeForm({
  poolId,
  position,
  decimals,
  isActive,
  maxRequests,
  onSuccess,
}: UnstakeFormProps) {
  const [amount, setAmount] = useState('')
  const { chainId } = useAccount()

  const contractAddress =
    chainId && (() => {
      try { return getContractAddress(chainId) }
      catch { return '0x0000000000000000000000000000000000000000' as `0x${string}` }
    })() || '0x0000000000000000000000000000000000000000'

  const amountWei = (() => {
    try {
      const [whole, frac = ''] = amount.split('.')
      const fracPadded = frac.padEnd(decimals, '0').slice(0, decimals)
      return (
        BigInt(whole || '0') * 10n ** BigInt(decimals) +
        BigInt(fracPadded || '0')
      )
    } catch {
      return 0n
    }
  })()

  const insufficientBalance = amountWei > 0n && amountWei > position.staked

  const { writeContractAsync, isPending } = useWriteContract()

  const handleUnstake = async () => {
    try {
      await writeContractAsync({
        abi: pandaCoinStakeABI,
        address: contractAddress as `0x${string}`,
        functionName: 'unstake',
        args: [BigInt(poolId), amountWei],
      })
      onSuccess()
      setAmount('')
    } catch {
      // user rejected or tx failed
    }
  }

  const setMax = () => {
    setAmount(
      formatTokenAmount(position.staked, decimals).replace(/,/g, '')
    )
  }

  if (!isActive) return null

  return (
    <div className="mt-3 rounded-lg border border-gray-800 bg-gray-900/50 p-4">
      <div className="mb-3 flex items-center gap-2">
        <input
          type="text"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
          placeholder="0.0"
          className="flex-1 bg-transparent font-mono text-2xl text-white outline-none placeholder:text-gray-600"
        />
        <button
          onClick={setMax}
          className="text-xs font-semibold text-blue-400 hover:text-blue-300"
        >
          MAX
        </button>
      </div>
      <div className="mb-3 text-xs text-gray-500">
        Staked: {formatTokenAmount(position.staked, decimals)}
      </div>
      {maxRequests ? (
        <div className="mb-3 text-xs text-yellow-400">
          Maximum unstake requests reached (20). Withdraw matured requests first.
        </div>
      ) : insufficientBalance ? (
        <div className="mb-3 text-xs text-red-400">
          Insufficient staked balance
        </div>
      ) : null}
      <button
        onClick={handleUnstake}
        disabled={
          insufficientBalance || amountWei === 0n || maxRequests || isPending
        }
        className="w-full rounded-lg bg-orange-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-500 disabled:opacity-40"
      >
        {isPending ? 'Unstaking...' : 'Unstake'}
      </button>
    </div>
  )
}
