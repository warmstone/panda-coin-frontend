import { useReadContract, useReadContracts } from 'wagmi'
import { useAccount } from 'wagmi'
import { pandaCoinStakeABI } from '@/lib/abi'
import { getContractAddress } from '@/lib/addresses'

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
  if (!chainId) return '0x0000000000000000000000000000000000000000'
  try {
    return getContractAddress(chainId)
  } catch {
    return '0x0000000000000000000000000000000000000000'
  }
}

export function usePools() {
  const { chainId } = useAccount()
  const address = getAddress(chainId)

  const { data: poolLength, isError: lenError } = useReadContract({
    abi: pandaCoinStakeABI,
    address,
    functionName: 'poolLength',
  })

  const count = poolLength ? Number(poolLength) : 0

  const contracts = Array.from({ length: count }, (_, i) => ({
    abi: pandaCoinStakeABI,
    address,
    functionName: 'getPool' as const,
    args: [BigInt(i)],
  }))

  const { data: poolsData, isLoading } = useReadContracts({
    contracts,
    query: { enabled: count > 0 },
  })

  const pools: PoolData[] =
    poolsData?.map((r, i) => {
      const p = r.result as unknown as [
        `0x${string}`,
        bigint,
        bigint,
        bigint,
        bigint,
        bigint,
        bigint,
        bigint,
        boolean,
        boolean,
      ]
      return {
        poolId: i,
        stTokenAddress: p[0],
        rewardRate: p[1],
        lockBlocks: p[2],
        startBlock: p[3],
        endBlock: p[4],
        lastRewardBlock: p[5],
        accPandaCoinPerST: p[6],
        stTokenAmount: p[7],
        exists: p[8],
        paused: p[9],
      }
    }) ?? []

  return { pools, isLoading, error: lenError }
}
