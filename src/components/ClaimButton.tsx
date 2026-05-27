'use client'

import { useWriteContract, useAccount } from 'wagmi'
import { pandaCoinStakeABI } from '@/lib/abi'
import { getContractAddress } from '@/lib/addresses'
import { formatTokenAmount } from '@/lib/format'

interface ClaimButtonProps {
  poolId: number
  amount: bigint
  onSuccess: () => void
}

export function ClaimButton({
  poolId,
  amount,
  onSuccess,
}: ClaimButtonProps) {
  const { chainId } = useAccount()

  const contractAddress =
    chainId && (() => {
      try { return getContractAddress(chainId) }
      catch { return '0x0000000000000000000000000000000000000000' as `0x${string}` }
    })() || '0x0000000000000000000000000000000000000000'

  const { writeContractAsync, isPending } = useWriteContract()

  const handleClaim = async () => {
    try {
      await writeContractAsync({
        abi: pandaCoinStakeABI,
        address: contractAddress as `0x${string}`,
        functionName: 'claim',
        args: [BigInt(poolId)],
      })
      onSuccess()
    } catch {
      // user rejected or tx failed
    }
  }

  const hasAmount = amount > 0n

  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-gray-500">
        Rewards: {formatTokenAmount(amount, 18)} PDC
      </span>
      <button
        onClick={handleClaim}
        disabled={!hasAmount || isPending}
        className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-purple-500 disabled:opacity-40"
      >
        {isPending ? 'Claiming...' : 'Claim'}
      </button>
    </div>
  )
}
