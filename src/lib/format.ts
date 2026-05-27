const BLOCK_TIME_SECONDS = 12

function toBigInt(n: bigint | number | undefined | null): bigint {
  if (typeof n === 'bigint') return n
  if (typeof n === 'number') return BigInt(Math.floor(n))
  return 0n
}

export function formatTokenAmount(amount: bigint, decimals = 18): string {
  const amt = toBigInt(amount)
  if (amt === 0n) return '0'
  const div = 10n ** BigInt(decimals)
  const whole = amt / div
  const frac = amt % div
  const fracStr = frac.toString().padStart(decimals, '0').slice(0, 4)
  const wholeFormatted = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  if (fracStr === '0000' || fracStr === '') return wholeFormatted
  return `${wholeFormatted}.${fracStr.replace(/0+$/, '') || '0'}`
}

export function formatBlocksToTime(blocks: bigint): string {
  const seconds = Number(toBigInt(blocks)) * BLOCK_TIME_SECONDS
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h`
  return `${Math.round(seconds / 86400)}d`
}

export function formatAPR(rewardRate: bigint, _totalStaked: bigint): string {
  const BLOCKS_PER_YEAR = 7200 * 365 // 2,628,000
  const rate = Number(toBigInt(rewardRate))
  if (rate === 0) return '0.00%'
  const apr = (rate * BLOCKS_PER_YEAR) / 1e18 * 100
  return `${apr.toFixed(2)}%`
}
