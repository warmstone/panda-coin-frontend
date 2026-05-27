import { http, createConfig, cookieStorage, createStorage } from 'wagmi'
import { getDefaultConfig } from 'connectkit'
import { supportedChains } from './chains'

export const config = createConfig(
  getDefaultConfig({
    chains: supportedChains,
    transports: Object.fromEntries(
      supportedChains.map((c) => [c.id, http()])
    ) as Record<number, ReturnType<typeof http>>,
    walletConnectProjectId:
      process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || '',
    appName: 'Panda Stake',
    appDescription: 'Stake tokens and earn PandaCoin rewards',
    appUrl: 'https://panda-stake.vercel.app',
    appIcon: '',
    ssr: true,
    storage: createStorage({
      storage: cookieStorage,
    }),
  })
)
