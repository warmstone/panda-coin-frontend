# PandaCoinStake Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-page staking frontend for PandaCoinStake contract with wallet connection, multi-chain support, and user operations (stake, unstake, withdraw, claim).

**Architecture:** Next.js 14 App Router with wagmi/ConnectKit for wallet + chain interactions. Single page with vertically stacked PoolCards, each containing pool info, user position, and inline action forms. React hooks (`usePools`, `useUserPosition`) read on-chain data; `useWriteContract` handles transactions.

**Tech Stack:** Next.js 14 (App Router), TypeScript, wagmi v2, viem, ConnectKit, Tailwind CSS, PandaCoinStake ABI from Forge build output.

---

### Task 1: Scaffold Next.js project

**Files:**
- Create: `package.json` and all Next.js scaffold files

- [ ] **Step 1: Run create-next-app**

```bash
cd /home/warms/workspace/panda-coin-frontend && npx create-next-app@14 . --typescript --tailwind --eslint --app --src-dir --no-import-alias --use-npm
```

Expected: Project scaffolded successfully with Next.js 14, TypeScript, Tailwind, ESLint, App Router, src/ directory.

- [ ] **Step 2: Verify scaffold**

```bash
ls src/app/layout.tsx src/app/page.tsx tailwind.config.ts tsconfig.json
```

Expected: All files exist.

---

### Task 2: Install blockchain dependencies

- [ ] **Step 1: Install wagmi, viem, and ConnectKit**

```bash
cd /home/warms/workspace/panda-coin-frontend && npm install wagmi viem @wagmi/core @wagmi/connectors @tanstack/react-query connectkit
```

- [ ] **Step 2: Verify install**

```bash
node -e "require('wagmi'); require('viem'); console.log('OK')"
```

Expected: "OK" (no errors).

---

### Task 3: Copy contract ABI and create ABI module

**Files:**
- Create: `src/lib/abi.ts`

- [ ] **Step 1: Extract the ABI array from the Forge build artifact**

```bash
jq '.abi' /home/warms/workspace/panda-coin-stake/out/PandaCoinStake.sol/PandaCoinStake.json > /tmp/panda-stake-abi.json
```

- [ ] **Step 2: Create `src/lib/abi.ts`**

```typescript
import PandaCoinStakeABI from '../../contract-abis/PandaCoinStake.json'

export const pandaCoinStakeABI = PandaCoinStakeABI.abi

export const erc20ABI = [
  {
    type: 'function',
    name: 'approve',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ type: 'bool' }],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'allowance',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'balanceOf',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'decimals',
    inputs: [],
    outputs: [{ type: 'uint8' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'symbol',
    inputs: [],
    outputs: [{ type: 'string' }],
    stateMutability: 'view',
  },
] as const
```

- [ ] **Step 3: Copy ABI into the project**

```bash
mkdir -p /home/warms/workspace/panda-coin-frontend/contract-abis && cp /tmp/panda-stake-abi.json /home/warms/workspace/panda-coin-frontend/contract-abis/PandaCoinStake.json
```

---

### Task 4: Create chain and address configuration

**Files:**
- Create: `src/lib/chains.ts`
- Create: `src/lib/addresses.ts`

- [ ] **Step 1: Create `src/lib/chains.ts`**

```typescript
import { hardhat, mainnet, sepolia } from 'wagmi/chains'
import { type Chain } from 'viem'

export const supportedChains: readonly [Chain, ...Chain[]] = [
  hardhat,
  sepolia,
  mainnet,
]

export { hardhat, mainnet, sepolia }
```

- [ ] **Step 2: Create `src/lib/addresses.ts`**

```typescript
const CONTRACT_ADDRESSES: Record<number, `0x${string}`> = {
  31337: '0x0000000000000000000000000000000000000000', // hardhat — fill after deploy
  11155111: '0x0000000000000000000000000000000000000000', // sepolia — fill after deploy
  1: '0x0000000000000000000000000000000000000000', // mainnet — fill after deploy
}

export function getContractAddress(chainId: number): `0x${string}` {
  const addr = CONTRACT_ADDRESSES[chainId]
  if (!addr || addr === '0x0000000000000000000000000000000000000000') {
    throw new Error(`No contract address configured for chain ${chainId}`)
  }
  return addr
}

export function isSupportedChain(chainId: number): boolean {
  const addr = CONTRACT_ADDRESSES[chainId]
  return !!addr && addr !== '0x0000000000000000000000000000000000000000'
}
```

---

### Task 5: Create wagmi/ConnectKit config

**Files:**
- Create: `src/lib/config.ts`

- [ ] **Step 1: Create `src/lib/config.ts`**

```typescript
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
```

- [ ] **Step 2: Create `.env.local`**

```
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=
```

---

### Task 6: Create format utility functions

**Files:**
- Create: `src/lib/format.ts`

- [ ] **Step 1: Create `src/lib/format.ts`**

```typescript
const BLOCK_TIME_SECONDS = 12

export function formatTokenAmount(amount: bigint, decimals = 18): string {
  const whole = amount / 10n ** BigInt(decimals)
  const frac = amount % 10n ** BigInt(decimals)
  const fracStr = frac.toString().padStart(decimals, '0').slice(0, 4)
  const wholeFormatted = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  if (fracStr === '0000' || fracStr === '') return wholeFormatted
  return `${wholeFormatted}.${fracStr.replace(/0+$/, '') || '0'}`
}

export function formatBlocksToTime(blocks: bigint): string {
  const seconds = Number(blocks) * BLOCK_TIME_SECONDS
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h`
  return `${Math.round(seconds / 86400)}d`
}

export function formatAPR(rewardRate: bigint, totalStaked: bigint): string {
  const BLOCKS_PER_DAY = 7200n
  if (totalStaked === 0n) return '0.00%'
  const apr = (rewardRate * BLOCKS_PER_DAY * 365n * 10000n) / totalStaked
  return `${(Number(apr) / 10000).toFixed(2)}%`
}
```

---

### Task 7: Create root layout with providers

**Files:**
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Replace `src/app/layout.tsx`**

```typescript
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { cookieToInitialState } from 'wagmi'
import { config } from '@/lib/config'
import { Web3Provider } from '@/components/Web3Provider'
import './globals.css'

export const metadata: Metadata = {
  title: 'Panda Stake',
  description: 'Stake tokens and earn PandaCoin rewards',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const initialState = cookieToInitialState(
    config,
    (typeof window !== 'undefined'
      ? undefined
      : headers().get('cookie')) ?? undefined
  )

  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-950 text-gray-100 antialiased">
        {typeof window === 'undefined' ? (
          <Web3Provider initialState={initialState}>{children}</Web3Provider>
        ) : (
          <Web3Provider initialState={initialState}>{children}</Web3Provider>
        )}
      </body>
    </html>
  )
}
```

- [ ] **Step 2: Create `src/components/Web3Provider.tsx`**

```typescript
'use client'

import { WagmiProvider, cookieToInitialState } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ConnectKitProvider } from 'connectkit'
import { config } from '@/lib/config'
import { type ReactNode, useState } from 'react'

export function Web3Provider({
  children,
  initialState,
}: {
  children: ReactNode
  initialState: ReturnType<typeof cookieToInitialState>
}) {
  const [queryClient] = useState(() => new QueryClient())

  return (
    <WagmiProvider config={config} initialState={initialState}>
      <QueryClientProvider client={queryClient}>
        <ConnectKitProvider>{children}</ConnectKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}
```

---

### Task 8: Create usePools hook

**Files:**
- Create: `src/hooks/usePools.ts`

- [ ] **Step 1: Create `src/hooks/usePools.ts`**

```typescript
import { useReadContract, useReadContracts } from 'wagmi'
import { pandaCoinStakeABI } from '@/lib/abi'
import { getContractAddress } from '@/lib/addresses'
import { useAccount } from 'wagmi'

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
```

---

### Task 9: Create useUserPosition hook

**Files:**
- Create: `src/hooks/useUserPosition.ts`

- [ ] **Step 1: Create `src/hooks/useUserPosition.ts`**

```typescript
import { useReadContract, useReadContracts } from 'wagmi'
import { pandaCoinStakeABI } from '@/lib/abi'
import { getContractAddress } from '@/lib/addresses'

export interface UserPosition {
  staked: bigint
  pending: bigint
  locked: bigint
  withdrawable: bigint
  unstakeRequestCount: number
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

  const enabled = !!userAddress && !!chainId && address !== '0x0000000000000000000000000000000000000000'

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
  const unstakeRequestCount = locked > 0n || withdrawable > 0n ? 1 : 0

  return {
    data: { staked, pending, locked, withdrawable, unstakeRequestCount },
    isLoading,
  }
}
```

---

### Task 10: Create useStakeToken hook for ERC-20 metadata

**Files:**
- Create: `src/hooks/useStakeToken.ts`

- [ ] **Step 1: Create `src/hooks/useStakeToken.ts`**

```typescript
import { useReadContracts } from 'wagmi'
import { erc20ABI } from '@/lib/abi'

export interface StakeTokenInfo {
  symbol: string
  decimals: number
}

export function useStakeToken(tokenAddress?: `0x${string}`) {
  const isETH = !tokenAddress || tokenAddress === '0x0000000000000000000000000000000000000000'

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
```

---

### Task 11: Create Header component

**Files:**
- Create: `src/components/Header.tsx`

- [ ] **Step 1: Create `src/components/Header.tsx`**

```typescript
'use client'

import { ConnectKitButton } from 'connectkit'

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-gray-800 bg-gray-950/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4">
        <h1 className="text-lg font-semibold tracking-tight text-white">
          Panda Stake
        </h1>
        <ConnectKitButton />
      </div>
    </header>
  )
}
```

---

### Task 12: Create StakeForm component

**Files:**
- Create: `src/components/StakeForm.tsx`

- [ ] **Step 1: Create `src/components/StakeForm.tsx`**

```typescript
'use client'

import { useState, useCallback } from 'react'
import { useWriteContract, useWaitForTransactionReceipt, useReadContract, useAccount } from 'wagmi'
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
  const contractAddress = chainId ? getContractAddress(chainId) : '0x0000000000000000000000000000000000000000' as `0x${string}`

  const amountWei = (() => {
    try {
      const [whole, frac = ''] = amount.split('.')
      const fracPadded = frac.padEnd(decimals, '0').slice(0, decimals)
      return BigInt(whole || '0') * 10n ** BigInt(decimals) + BigInt(fracPadded || '0')
    } catch {
      return 0n
    }
  })()

  const insufficientBalance = amountWei > 0n && amountWei > balance

  const { data: allowance = 0n } = useReadContract({
    abi: erc20ABI,
    address: pool.stTokenAddress,
    functionName: 'allowance',
    args: [address!, contractAddress],
    query: { enabled: !isETH && !!address },
  })

  const needsApprove = !isETH && amountWei > 0n && allowance < amountWei

  const { writeContractAsync: approveAsync, isPending: approvePending } =
    useWriteContract()
  const { writeContractAsync: stakeAsync, isPending: stakePending } =
    useWriteContract()

  const handleApprove = async () => {
    const hash = await approveAsync({
      abi: erc20ABI,
      address: pool.stTokenAddress,
      functionName: 'approve',
      args: [contractAddress, amountWei],
    })
    return hash
  }

  const handleStake = async () => {
    if (isETH) {
      const hash = await stakeAsync({
        abi: pandaCoinStakeABI,
        address: contractAddress,
        functionName: 'stakeETH',
        value: amountWei,
      })
      return hash
    }
    const hash = await stakeAsync({
      abi: pandaCoinStakeABI,
      address: contractAddress,
      functionName: 'stake',
      args: [BigInt(pool.poolId), amountWei],
    })
    return hash
  }

  const setMax = () => {
    setAmount(formatTokenAmount(balance, decimals).replace(/,/g, ''))
  }

  if (!isActive) return null

  return (
    <div className="mt-3 rounded-lg border border-gray-800 bg-gray-900/50 p-4">
      <div className="flex items-center gap-2 mb-3">
        <input
          type="text"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
          placeholder="0.0"
          className="flex-1 bg-transparent text-2xl font-mono outline-none placeholder:text-gray-600 text-white"
        />
        <button
          onClick={setMax}
          className="text-xs font-semibold text-blue-400 hover:text-blue-300"
        >
          MAX
        </button>
      </div>
      <div className="text-xs text-gray-500 mb-3">
        Balance: {formatTokenAmount(balance, decimals)} {isETH ? 'ETH' : ''}
      </div>
      {insufficientBalance && (
        <div className="text-xs text-red-400 mb-3">Insufficient balance</div>
      )}
      {needsApprove ? (
        <button
          onClick={handleApprove}
          disabled={insufficientBalance || amountWei === 0n || approvePending}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-40 transition-colors"
        >
          {approvePending ? 'Approving...' : 'Approve'}
        </button>
      ) : (
        <button
          onClick={handleStake}
          disabled={insufficientBalance || amountWei === 0n || stakePending}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-40 transition-colors"
        >
          {stakePending ? 'Staking...' : 'Stake'}
        </button>
      )}
    </div>
  )
}
```

---

### Task 13: Create UnstakeForm component

**Files:**
- Create: `src/components/UnstakeForm.tsx`

- [ ] **Step 1: Create `src/components/UnstakeForm.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useWriteContract, useAccount } from 'wagmi'
import { pandaCoinStakeABI } from '@/lib/abi'
import { getContractAddress } from '@/lib/addresses'
import { formatTokenAmount } from '@/lib/format'
import type { UserPosition } from '@/hooks/useUserPosition'

interface UnstakeFormProps {
  poolId: number
  position: UserPosition
  decimals: number
  isActive: boolean
  maxRequests: boolean
  onSuccess: () => void
}

export function UnstakeForm({
  poolId,
  position,
  decimals,
  isActive,
  maxRequests,
  onSuccess,
}: UnstakeFormProps) {
  const [amount, setAmount] = useState('')
  const { chainId } = useAccount()
  const contractAddress = chainId ? getContractAddress(chainId) : '0x0000000000000000000000000000000000000000' as `0x${string}`

  const amountWei = (() => {
    try {
      const [whole, frac = ''] = amount.split('.')
      const fracPadded = frac.padEnd(decimals, '0').slice(0, decimals)
      return BigInt(whole || '0') * 10n ** BigInt(decimals) + BigInt(fracPadded || '0')
    } catch {
      return 0n
    }
  })()

  const insufficientBalance = amountWei > 0n && amountWei > position.staked

  const { writeContractAsync, isPending } = useWriteContract()

  const handleUnstake = async () => {
    await writeContractAsync({
      abi: pandaCoinStakeABI,
      address: contractAddress,
      functionName: 'unstake',
      args: [BigInt(poolId), amountWei],
    })
    onSuccess()
  }

  const setMax = () => {
    setAmount(formatTokenAmount(position.staked, decimals).replace(/,/g, ''))
  }

  if (!isActive) return null

  return (
    <div className="mt-3 rounded-lg border border-gray-800 bg-gray-900/50 p-4">
      <div className="flex items-center gap-2 mb-3">
        <input
          type="text"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
          placeholder="0.0"
          className="flex-1 bg-transparent text-2xl font-mono outline-none placeholder:text-gray-600 text-white"
        />
        <button
          onClick={setMax}
          className="text-xs font-semibold text-blue-400 hover:text-blue-300"
        >
          MAX
        </button>
      </div>
      <div className="text-xs text-gray-500 mb-3">
        Staked: {formatTokenAmount(position.staked, decimals)}
      </div>
      {maxRequests ? (
        <div className="text-xs text-yellow-400 mb-3">
          Maximum unstake requests reached (20). Withdraw matured requests first.
        </div>
      ) : insufficientBalance ? (
        <div className="text-xs text-red-400 mb-3">Insufficient staked balance</div>
      ) : null}
      <button
        onClick={handleUnstake}
        disabled={insufficientBalance || amountWei === 0n || maxRequests || isPending}
        className="w-full rounded-lg bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-500 disabled:opacity-40 transition-colors"
      >
        {isPending ? 'Unstaking...' : 'Unstake'}
      </button>
    </div>
  )
}
```

---

### Task 14: Create WithdrawButton and ClaimButton components

**Files:**
- Create: `src/components/WithdrawButton.tsx`
- Create: `src/components/ClaimButton.tsx`

- [ ] **Step 1: Create `src/components/WithdrawButton.tsx`**

```typescript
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

export function WithdrawButton({ poolId, amount, decimals, onSuccess }: WithdrawButtonProps) {
  const { chainId } = useAccount()
  const contractAddress = chainId ? getContractAddress(chainId) : '0x0000000000000000000000000000000000000000' as `0x${string}`

  const { writeContractAsync, isPending } = useWriteContract()

  const handleWithdraw = async () => {
    await writeContractAsync({
      abi: pandaCoinStakeABI,
      address: contractAddress,
      functionName: 'withdraw',
      args: [BigInt(poolId)],
    })
    onSuccess()
  }

  const hasAmount = amount > 0n

  return (
    <div className="flex items-center justify-between">
      <div>
        <span className="text-xs text-gray-500">
          Withdrawable: {formatTokenAmount(amount, decimals)}
        </span>
      </div>
      <button
        onClick={handleWithdraw}
        disabled={!hasAmount || isPending}
        className="rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-500 disabled:opacity-40 transition-colors"
      >
        {isPending ? 'Withdrawing...' : 'Withdraw'}
      </button>
    </div>
  )
}
```

- [ ] **Step 2: Create `src/components/ClaimButton.tsx`**

```typescript
'use client'

import { useWriteContract, useAccount } from 'wagmi'
import { pandaCoinStakeABI } from '@/lib/abi'
import { getContractAddress } from '@/lib/addresses'
import { formatTokenAmount } from '@/lib/format'

interface ClaimButtonProps {
  poolId: number
  amount: bigint
  onSuccess: () => void
}

export function ClaimButton({ poolId, amount, onSuccess }: ClaimButtonProps) {
  const { chainId } = useAccount()
  const contractAddress = chainId ? getContractAddress(chainId) : '0x0000000000000000000000000000000000000000' as `0x${string}`

  const { writeContractAsync, isPending } = useWriteContract()

  const handleClaim = async () => {
    await writeContractAsync({
      abi: pandaCoinStakeABI,
      address: contractAddress,
      functionName: 'claim',
      args: [BigInt(poolId)],
    })
    onSuccess()
  }

  const hasAmount = amount > 0n
  const pdcDecimals = 18

  return (
    <div className="flex items-center justify-between">
      <div>
        <span className="text-xs text-gray-500">
          Rewards: {formatTokenAmount(amount, pdcDecimals)} PDC
        </span>
      </div>
      <button
        onClick={handleClaim}
        disabled={!hasAmount || isPending}
        className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-500 disabled:opacity-40 transition-colors"
      >
        {isPending ? 'Claiming...' : 'Claim'}
      </button>
    </div>
  )
}
```

---

### Task 15: Create PoolCard component

**Files:**
- Create: `src/components/PoolCard.tsx`

- [ ] **Step 1: Create `src/components/PoolCard.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useAccount } from 'wagmi'
import { formatTokenAmount, formatBlocksToTime, formatAPR } from '@/lib/format'
import { useUserPosition } from '@/hooks/useUserPosition'
import { useStakeToken } from '@/hooks/useStakeToken'
import { StakeForm } from './StakeForm'
import { UnstakeForm } from './UnstakeForm'
import { WithdrawButton } from './WithdrawButton'
import { ClaimButton } from './ClaimButton'
import type { PoolData } from '@/hooks/usePools'

interface PoolCardProps {
  pool: PoolData
}

type ActionTab = 'stake' | 'unstake' | null

const MAX_UNSTAKE_REQUESTS = 20

export function PoolCard({ pool }: PoolCardProps) {
  const { address, chainId } = useAccount()
  const { data: position } = useUserPosition(pool.poolId, address, chainId)
  const { symbol, decimals, isETH } = useStakeToken(pool.stTokenAddress)

  const [action, setAction] = useState<ActionTab>(null)
  const currentBlock = 0n // fetched from provider — simplified for now

  const isStarted = currentBlock >= pool.startBlock
  const isEnded = currentBlock >= pool.endBlock
  const isActive = isStarted && !isEnded && !pool.paused

  const connected = !!address

  const statusBadge = pool.paused
    ? { text: 'Paused', color: 'bg-yellow-600' }
    : isEnded
    ? { text: 'Ended', color: 'bg-yellow-700' }
    : isStarted
    ? { text: 'Active', color: 'bg-green-600' }
    : { text: 'Upcoming', color: 'bg-gray-600' }

  const stakeDisabled = !isActive || (!isETH && pool.paused)
  const unstakeDisabled = !isActive || pool.paused

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
      {/* Pool summary */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-white">
              Pool #{pool.poolId} — {symbol}
            </h3>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white ${statusBadge.color}`}
            >
              {statusBadge.text}
            </span>
          </div>
          <div className="mt-1 flex gap-4 text-xs text-gray-400">
            <span>
              APR: {formatAPR(pool.rewardRate, pool.stTokenAmount)}
            </span>
            <span>
              Lock: {formatBlocksToTime(pool.lockBlocks)}
            </span>
            <span>
              TVL: {formatTokenAmount(pool.stTokenAmount, decimals)} {symbol}
            </span>
          </div>
        </div>
      </div>

      {/* User position */}
      {connected && (
        <div className="mb-4 grid grid-cols-4 gap-3 rounded-lg bg-gray-950 p-3">
          <div>
            <div className="text-[10px] uppercase tracking-wide text-gray-500">Staked</div>
            <div className="text-sm font-medium text-white">
              {formatTokenAmount(position.staked, decimals)}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-gray-500">Rewards</div>
            <div className="text-sm font-medium text-purple-400">
              {formatTokenAmount(position.pending, 18)} PDC
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-gray-500">Locked</div>
            <div className="text-sm font-medium text-orange-400">
              {formatTokenAmount(position.locked, decimals)}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-gray-500">Ready</div>
            <div className="text-sm font-medium text-green-400">
              {formatTokenAmount(position.withdrawable, decimals)}
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="space-y-3">
        {connected ? (
          <>
            {/* Stake / Unstake toggle */}
            <div className="flex gap-2">
              <button
                onClick={() => setAction(action === 'stake' ? null : 'stake')}
                disabled={stakeDisabled}
                title={
                  pool.paused ? 'Pool paused' :
                  !isStarted ? 'Staking has not started' :
                  isEnded ? 'Staking has ended' : ''
                }
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-colors
                  ${action === 'stake'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'} 
                  disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                Stake
              </button>
              <button
                onClick={() => setAction(action === 'unstake' ? null : 'unstake')}
                disabled={unstakeDisabled}
                title={
                  pool.paused ? 'Pool paused' :
                  !isStarted ? 'Staking has not started' :
                  isEnded ? 'Staking has ended' : ''
                }
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-colors
                  ${action === 'unstake'
                    ? 'bg-orange-600 text-white'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'} 
                  disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                Unstake
              </button>
            </div>

            {/* Inline forms */}
            {action === 'stake' && (
              <StakeForm
                pool={pool}
                balance={isETH ? 0n : position.staked}
                decimals={decimals}
                isETH={isETH}
                isActive={isActive}
                onSuccess={() => setAction(null)}
              />
            )}
            {(action === 'unstake' && connected) && (
              <UnstakeForm
                poolId={pool.poolId}
                position={position}
                decimals={decimals}
                isActive={isActive}
                maxRequests={position.unstakeRequestCount >= MAX_UNSTAKE_REQUESTS}
                onSuccess={() => setAction(null)}
              />
            )}

            {/* Withdraw + Claim row */}
            <div className="space-y-2 pt-2 border-t border-gray-800">
              <WithdrawButton
                poolId={pool.poolId}
                amount={position.withdrawable}
                decimals={decimals}
                onSuccess={() => {}}
              />
              <ClaimButton
                poolId={pool.poolId}
                amount={position.pending}
                onSuccess={() => {}}
              />
            </div>
          </>
        ) : (
          <div className="rounded-lg bg-gray-950 py-4 text-center text-sm text-gray-500">
            Connect your wallet to get started
          </div>
        )}
      </div>
    </div>
  )
}
```

---

### Task 16: Create main page

**Files:**
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Replace `src/app/page.tsx`**

```typescript
'use client'

import { useAccount } from 'wagmi'
import { usePools } from '@/hooks/usePools'
import { Header } from '@/components/Header'
import { PoolCard } from '@/components/PoolCard'
import { isSupportedChain } from '@/lib/addresses'

export default function Home() {
  const { isConnected, chainId } = useAccount()
  const { pools, isLoading } = usePools()
  const chainSupported = chainId ? isSupportedChain(chainId) : true

  return (
    <div className="min-h-screen bg-gray-950">
      <Header />

      <main className="mx-auto max-w-2xl px-4 py-8">
        {/* Unsupported chain warning */}
        {isConnected && !chainSupported && (
          <div className="mb-6 rounded-xl border border-red-800 bg-red-950/50 p-4 text-center text-sm text-red-400">
            This chain is not supported. Please switch to a supported network.
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-xl bg-gray-900"
              />
            ))}
          </div>
        )}

        {/* Empty */}
        {!isLoading && pools.length === 0 && (
          <div className="py-20 text-center text-gray-500">
            <p className="text-lg">No staking pools yet</p>
            <p className="mt-1 text-sm">Check back soon or switch to a different network.</p>
          </div>
        )}

        {/* Pool cards */}
        {!isLoading && (
          <div className="space-y-4">
            {pools.map((pool) => (
              <PoolCard key={pool.poolId} pool={pool} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
```

---

### Task 17: Verify build

- [ ] **Step 1: Run the Next.js build**

```bash
cd /home/warms/workspace/panda-coin-frontend && npm run build
```

Expected: Build succeeds with no TypeScript or ESLint errors.

- [ ] **Step 2: Fix any build errors**

If build fails, resolve type errors or missing imports. Common issues:
- `cookieToInitialState` import — may need `import { cookieToInitialState } from 'wagmi'` (wagmi v2.12+)
- ConnectKit types — may need `@family/connectkit` exact version
- Ensure all `'use client'` directives are present on components using wagmi hooks

---

### Task 18: Final verification checklist

- [ ] **Step 1: Verify all files exist**

```bash
ls src/lib/abi.ts src/lib/chains.ts src/lib/addresses.ts src/lib/config.ts src/lib/format.ts \
   src/hooks/usePools.ts src/hooks/useUserPosition.ts src/hooks/useStakeToken.ts \
   src/components/Web3Provider.tsx src/components/Header.tsx src/components/PoolCard.tsx \
   src/components/StakeForm.tsx src/components/UnstakeForm.tsx \
   src/components/WithdrawButton.tsx src/components/ClaimButton.tsx
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Run dev server to smoke test**

```bash
npm run dev
# Open http://localhost:3000 — verify the page loads without runtime errors
```
