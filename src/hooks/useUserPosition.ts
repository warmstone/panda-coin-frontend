import { useReadContracts } from 'wagmi'
import { pandaCoinStakeABI } from '@/lib/abi'
import { getContractAddress } from '@/lib/addresses'

export interface UserPosition {
  staked: bigint
  pending: bigint
  locked: bigint
  withdrawable: bigint
}

export function useUserPosition(
  poolId: number,
  userAddress?: `0x${string}`,
  chainId?: number
): { data: UserPosition; isLoading: boolean } {
  let address: `0x${string}` = '0x0000000000000000000000000000000000000000'
  try {
    address = chainId ? getContractAddress(chainId) : address
  } catch {
    // unsupported chain
  }

  const enabled =
    !!userAddress &&
    !!chainId &&
    address !== '0x0000000000000000000000000000000000000000'

  const { data: results, isLoading } = useReadContracts({
    contracts: [
      {
        abi: pandaCoinStakeABI,
        address,
        functionName: 'stakingBalance',
        args: [BigInt(poolId), userAddress!],
      },
      {
        abi: pandaCoinStakeABI,
        address,
        functionName: 'pendingReward',
        args: [BigInt(poolId), userAddress!],
      },
      {
        abi: pandaCoinStakeABI,
        address,
        functionName: 'withdrawAmount',
        args: [BigInt(poolId), userAddress!],
      },
    ],
    query: { enabled },
  })

  const staked = (results?.[0]?.result as bigint) ?? 0n
  const pending = (results?.[1]?.result as bigint) ?? 0n
  const withdrawAmt = results?.[2]?.result as [bigint, bigint] | undefined
  const locked = withdrawAmt?.[0] ?? 0n
  const withdrawable = withdrawAmt?.[1] ?? 0n

  return {
    data: { staked, pending, locked, withdrawable },
    isLoading,
  }
}
