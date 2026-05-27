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
  const b = toBigInt(blocks)
  const seconds = Number(b) * BLOCK_TIME_SECONDS
  let time: string
  if (seconds < 60) time = `${seconds}s`
  else if (seconds < 3600) time = `${Math.round(seconds / 60)}m`
  else if (seconds < 86400) time = `${Math.round(seconds / 3600)}h`
  else time = `${Math.round(seconds / 86400)}d`
  return `${b.toString()} blocks (~${time})`
}

export function formatAPR(rewardRate: bigint): string {
  const BLOCKS_PER_YEAR = 7200n * 365n // 2,628,000
  const rate = toBigInt(rewardRate)
  if (rate === 0n) return '0.00%'
  // APR = rewardRate * blocksPerYear / 1e18 * 100
  // Multiply by 10000 for 2 decimal places, then divide at the end
  const aprScaled = (rate * BLOCKS_PER_YEAR * 10000n) / (10n ** 18n)
  return `${(Number(aprScaled) / 10000).toFixed(2)}%`
}
