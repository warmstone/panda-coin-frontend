import { hardhat, mainnet, sepolia } from 'wagmi/chains'
import { type Chain } from 'viem'

export const supportedChains: readonly [Chain, ...Chain[]] = [
  hardhat,
  sepolia,
  mainnet,
]

export { hardhat, mainnet, sepolia }
