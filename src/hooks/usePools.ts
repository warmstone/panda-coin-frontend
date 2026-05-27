import { useReadContract, useReadContracts } from 'wagmi'
import { useAccount } from 'wagmi'
import { pandaCoinStakeABI } from '@/lib/abi'
import { getContractAddress } from '@/lib/addresses'
import { supportedChains } from '@/lib/chains'

export interface PoolData {
  poolId: number
  stTokenAddress: `0x${string}`
  rewardRate: bigint
  lockBlocks: bigint
  startBlock: bigint
  endBlock: bigint
  lastRewardBlock: bigint
  accPandaCoinPerST: bigint
  stTokenAmount: bigint
  exists: boolean
  paused: boolean
}

function getAddress(chainId?: number): `0x${string}` {
  // Default to first supported chain when wallet not connected
  const id = chainId ?? supportedChains[0].id
  try {
    return getContractAddress(id)
  } catch {
    return '0x0000000000000000000000000000000000000000'
  }
}

export function usePools() {
  const { chainId } = useAccount()
  // When wallet not connected, fall back to first supported chain
  const chainIdOrFallback = chainId ?? supportedChains[0].id
  const address = getAddress(chainIdOrFallback)

  const { data: poolLength, isError: lenError } = useReadContract({
    abi: pandaCoinStakeABI,
    address,
    functionName: 'poolLength',
    chainId: chainIdOrFallback,
  })

  const count = poolLength ? Number(poolLength) : 0

  const contracts = Array.from({ length: count }, (_, i) => ({
    abi: pandaCoinStakeABI,
    address,
    functionName: 'getPool' as const,
    args: [BigInt(i)],
    chainId: chainIdOrFallback,
  }))

  const { data: poolsData, isLoading } = useReadContracts({
    contracts,
    query: { enabled: count > 0 },
  })

  const pools: PoolData[] =
    poolsData?.map((r, i) => {
      // viem decodes named tuple components as an object, not an array
      const p = r.result as Record<string, unknown> | undefined
      if (!p) {
        return {
          poolId: i,
          stTokenAddress: '0x0000000000000000000000000000000000000000' as `0x${string}`,
          rewardRate: 0n,
          lockBlocks: 0n,
          startBlock: 0n,
          endBlock: 0n,
          lastRewardBlock: 0n,
          accPandaCoinPerST: 0n,
          stTokenAmount: 0n,
          exists: false,
          paused: false,
        }
      }
      return {
        poolId: i,
        stTokenAddress: (p.stTokenAddress ?? p[0]) as `0x${string}`,
        rewardRate: (p.rewardRate ?? p[1] ?? 0n) as bigint,
        lockBlocks: (p.lockBlocks ?? p[2] ?? 0n) as bigint,
        startBlock: (p.startBlock ?? p[3] ?? 0n) as bigint,
        endBlock: (p.endBlock ?? p[4] ?? 0n) as bigint,
        lastRewardBlock: (p.lastRewardBlock ?? p[5] ?? 0n) as bigint,
        accPandaCoinPerST: (p.accPandaCoinPerST ?? p[6] ?? 0n) as bigint,
        stTokenAmount: (p.stTokenAmount ?? p[7] ?? 0n) as bigint,
        exists: (p.exists ?? p[8] ?? false) as boolean,
        paused: (p.paused ?? p[9] ?? false) as boolean,
      }
    }) ?? []

  return { pools, isLoading, error: lenError }
}
