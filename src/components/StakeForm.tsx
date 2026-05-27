'use client'

import { useState } from 'react'
import { useWriteContract, useReadContract, useAccount } from 'wagmi'
import { pandaCoinStakeABI, erc20ABI } from '@/lib/abi'
import { getContractAddress } from '@/lib/addresses'
import { formatTokenAmount } from '@/lib/format'
import type { PoolData } from '@/hooks/usePools'

interface StakeFormProps {
  pool: PoolData
  balance: bigint
  decimals: number
  isETH: boolean
  isActive: boolean
  onSuccess: () => void
}

export function StakeForm({
  pool,
  balance,
  decimals,
  isETH,
  isActive,
  onSuccess,
}: StakeFormProps) {
  const [amount, setAmount] = useState('')
  const { address, chainId } = useAccount()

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

  const insufficientBalance = amountWei > 0n && amountWei > balance

  const { data: allowance = 0n } = useReadContract({
    abi: erc20ABI,
    address: pool.stTokenAddress,
    functionName: 'allowance',
    args: [address!, contractAddress as `0x${string}`],
    query: { enabled: !isETH && !!address },
  })

  const needsApprove = !isETH && amountWei > 0n && allowance < amountWei

  const { writeContractAsync: approveAsync, isPending: approvePending } =
    useWriteContract()
  const { writeContractAsync: stakeAsync, isPending: stakePending } =
    useWriteContract()

  const handleApprove = async () => {
    try {
      await approveAsync({
        abi: erc20ABI,
        address: pool.stTokenAddress,
        functionName: 'approve',
        args: [contractAddress as `0x${string}`, amountWei],
      })
    } catch {
      // user rejected or tx failed — silently ignore
    }
  }

  const handleStake = async () => {
    try {
      if (isETH) {
        await stakeAsync({
          abi: pandaCoinStakeABI,
          address: contractAddress as `0x${string}`,
          functionName: 'stakeETH',
          value: amountWei,
        })
      } else {
        await stakeAsync({
          abi: pandaCoinStakeABI,
          address: contractAddress as `0x${string}`,
          functionName: 'stake',
          args: [BigInt(pool.poolId), amountWei],
        })
      }
      onSuccess()
      setAmount('')
    } catch {
      // user rejected or tx failed
    }
  }

  const setMax = () => {
    setAmount(formatTokenAmount(balance, decimals).replace(/,/g, ''))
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
        Balance: {formatTokenAmount(balance, decimals)} {isETH ? 'ETH' : ''}
      </div>
      {insufficientBalance && (
        <div className="mb-3 text-xs text-red-400">Insufficient balance</div>
      )}
      {needsApprove ? (
        <button
          onClick={handleApprove}
          disabled={insufficientBalance || amountWei === 0n || approvePending}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-40"
        >
          {approvePending ? 'Approving...' : 'Approve'}
        </button>
      ) : (
        <button
          onClick={handleStake}
          disabled={insufficientBalance || amountWei === 0n || stakePending}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-40"
        >
          {stakePending ? 'Staking...' : 'Stake'}
        </button>
      )}
    </div>
  )
}
