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

export function formatAPR(rewardRate: bigint, _totalStaked: bigint): string {
  const BLOCKS_PER_YEAR = 7200 * 365 // 2,628,000
  const rate = Number(rewardRate)
  if (rate === 0) return '0.00%'
  // rewardRate is per-staked-token per block, 18-decimal precision
  // APR = rewardRate * blocksPerYear / 1e18 * 100
  const apr = (rate * BLOCKS_PER_YEAR) / 1e18 * 100
  return `${apr.toFixed(2)}%`
}
