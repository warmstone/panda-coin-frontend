'use client'

import { useWriteContract, useAccount } from 'wagmi'
import { pandaCoinStakeABI } from '@/lib/abi'
import { getContractAddress } from '@/lib/addresses'
import { formatTokenAmount } from '@/lib/format'

interface WithdrawButtonProps {
  poolId: number
  amount: bigint
  decimals: number
  onSuccess: () => void
}

export function WithdrawButton({
  poolId,
  amount,
  decimals,
  onSuccess,
}: WithdrawButtonProps) {
  const { chainId } = useAccount()

  const contractAddress =
    chainId && (() => {
      try { return getContractAddress(chainId) }
      catch { return '0x0000000000000000000000000000000000000000' as `0x${string}` }
    })() || '0x0000000000000000000000000000000000000000'

  const { writeContractAsync, isPending } = useWriteContract()

  const handleWithdraw = async () => {
    try {
      await writeContractAsync({
        abi: pandaCoinStakeABI,
        address: contractAddress as `0x${string}`,
        functionName: 'withdraw',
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
        Withdrawable: {formatTokenAmount(amount, decimals)}
      </span>
      <button
        onClick={handleWithdraw}
        disabled={!hasAmount || isPending}
        className="rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-green-500 disabled:opacity-40"
      >
        {isPending ? 'Withdrawing...' : 'Withdraw'}
      </button>
    </div>
  )
}
