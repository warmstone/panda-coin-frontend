import { useReadContracts } from 'wagmi'
import { useAccount } from 'wagmi'
import { erc20ABI } from '@/lib/abi'
import { supportedChains } from '@/lib/chains'

export interface StakeTokenInfo {
  symbol: string
  decimals: number
  isETH: boolean
}

export function useStakeToken(tokenAddress?: `0x${string}`): StakeTokenInfo {
  const { chainId } = useAccount()
  const cid = chainId ?? supportedChains[0].id

  const isETH =
    !tokenAddress ||
    tokenAddress === '0x0000000000000000000000000000000000000000'

  const { data: results } = useReadContracts({
    contracts: [
      { abi: erc20ABI, address: tokenAddress!, functionName: 'symbol', chainId: cid },
      { abi: erc20ABI, address: tokenAddress!, functionName: 'decimals', chainId: cid },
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
