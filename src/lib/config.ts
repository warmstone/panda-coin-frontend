import { http, createConfig } from 'wagmi'
import { hardhat, sepolia, mainnet } from 'wagmi/chains'
import { getDefaultConfig } from 'connectkit'

export const config = createConfig(
  getDefaultConfig({
    chains: [hardhat, sepolia, mainnet],
    transports: {
      [hardhat.id]: http('http://127.0.0.1:8545'),
      [sepolia.id]: http(),
      [mainnet.id]: http(),
    },
    walletConnectProjectId:
      process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || '',
    appName: 'Panda Stake',
    appDescription: 'Stake tokens and earn PandaCoin rewards',
  })
)
