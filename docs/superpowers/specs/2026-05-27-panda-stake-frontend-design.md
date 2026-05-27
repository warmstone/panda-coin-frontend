# PandaCoinStake Frontend Design Spec

**Date:** 2026-05-27

## Overview

Frontend for the PandaCoinStake multi-pool staking contract. User-only operations: stake, unstake, withdraw, and claim rewards across multiple staking pools on multiple EVM chains.

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Blockchain | wagmi (React Hooks) + viem (contract calls) |
| Wallet UI | ConnectKit (wagmi-native, zero-config) |
| Styling | Tailwind CSS |
| Contract ABI | Extracted from `../panda-coin-stake/out/PandaCoinStake.sol/PandaCoinStake.json` |

## Architecture

### Multi-chain

wagmi natively supports multi-chain. A `chain → contract address` map drives deployment. User switches chains via the wallet UI; the app reads the current chain and resolves the correct contract address.

### Data Flow

```
User action → wagmi writeContract → wallet signature → tx on chain
            → waitForTransactionReceipt → refresh readContract hooks

Page load → wagmi readContract → on-chain data → render
```

**Read calls (no gas):** `poolLength`, `getPool`, `stakingBalance`, `pendingReward`, `withdrawAmount`

**Write calls (requires signature):** `stake`, `stakeETH`, `unstake`, `withdraw`, `claim`

### Project Structure

```
src/
  app/
    layout.tsx          # Root layout + providers (wagmi, ConnectKit)
    page.tsx             # Main page
  components/
    Header.tsx           # Wallet + chain switcher
    PoolCard.tsx          # Single pool card (container)
    StakeForm.tsx         # Stake input + submit (ERC-20 and ETH)
    UnstakeForm.tsx       # Unstake input + submit
    WithdrawButton.tsx    # Withdraw matured requests
    ClaimButton.tsx       # Claim rewards
  hooks/
    usePools.ts           # Fetch all pools
    useUserPosition.ts    # User position per pool (balance, pending, locked, withdrawable)
  lib/
    abi.ts                # Contract ABI
    addresses.ts          # Chain ID → contract address map
    chains.ts             # wagmi chain configs
```

## Design: Single-Page Card Layout

One page. All pools rendered as vertically stacked cards.

### Header

Left: title/brand "Panda Stake". Right: ConnectKit wallet button (handles connect + chain switch). Single row, minimal.

### PoolCard

Three zones per card:

**1. Pool summary row** — pool identifier (Pool #0 / ETH, Pool #1 / USDC), reward rate (APR), lock period (blocks + estimated time), TVL (total staked).

**2. User position row** — four metrics horizontally: staked balance, pending rewards, locked (unstaking in progress), withdrawable (matured). Shows "-" when wallet not connected.

**3. Action zone** — four buttons: Stake / Unstake / Withdraw / Claim. Clicking replaces the button with an inline input panel (amount field + confirm button). Withdraw and Claim show the available amount and are disabled when zero.

**Pool status badges:** not started (gray) / active (green) / ended (yellow).

### StakeForm / UnstakeForm

- Inline expansion replacing the action button
- Amount input with "MAX" shortcut
- Real-time balance display
- ERC-20 pools: checks allowance, prompts approve if needed, then stake
- ETH pool (pool 0): uses `stakeETH()` directly, no approve
- Shows pending status + block confirmations after submission

### WithdrawButton / ClaimButton

- Displays withdrawable/claimable total
- One-click transaction (no amount input needed)
- Disabled when amount is zero

## Error Handling

### Transaction errors
- User cancels signature → ignore silently
- On-chain revert → parse reason string and display to user
- Insufficient gas → prompt to top up

### Business boundaries
- Token allowance insufficient → prompt approve before stake
- Pool not started/ended → Stake/Unstake disabled with tooltip
- Pool paused → Stake/Unstake disabled with tooltip
- Global pause → top banner, all write buttons disabled
- Unstake limit (20 requests max) → Unstake disabled with tooltip when at limit
- Insufficient balance → inline input validation, red highlight + error text

### Chain states
- Wallet not connected → all write buttons replaced with "Connect Wallet" CTA
- Wrong network → prompt to switch to a supported chain
- Contract not deployed on current chain → "Unsupported chain" message

### Number formatting
- Large numbers: comma-separated, max 4 decimal places truncated
- Block counts → estimated time (12s/block → min/hours/days)
- APR: `rewardRate * blocks_per_day * pdc_price / totalStaked`

## Dependencies

- wagmi, viem, @wagmi/connectors
- ConnectKit (@family/connectkit)
- Tailwind CSS
- PandaCoinStake contract ABI (from `../panda-coin-stake/out/`)
