import { useReadContracts } from 'wagmi'
import { erc20ABI } from '@/lib/abi'

export interface StakeTokenInfo {
  symbol: string
  decimals: number
  isETH: boolean
}

export function useStakeToken(tokenAddress?: `0x${string}`): StakeTokenInfo {
  const isETH =
    !tokenAddress ||
    tokenAddress === '0x0000000000000000000000000000000000000000'

  const { data: results } = useReadContracts({
    contracts: [
      { abi: erc20ABI, address: tokenAddress!, functionName: 'symbol' },
      { abi: erc20ABI, address: tokenAddress!, functionName: 'decimals' },
    ],
    query: { enabled: !!tokenAddress && !isETH },
  })

  if (isETH) {
    return { symbol: 'ETH', decimals: 18, isETH: true }
  }

  return {
    symbol: (results?.[0]?.result as string) ?? '???',
    decimals: (results?.[1]?.result as number) ?? 18,
    isETH: false,
  }
}
