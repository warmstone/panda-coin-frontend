const CONTRACT_ADDRESSES: Record<number, `0x${string}`> = {
  31337: '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0', // anvil — PandaCoinStake Proxy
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
