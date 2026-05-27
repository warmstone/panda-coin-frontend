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
