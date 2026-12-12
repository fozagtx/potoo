import { parseAbi } from "viem"

export const vaultAbi = parseAbi([
  "struct Limits { uint128 capUsdc; int24 maxWidth; uint16 maxDriftBps; }",
  "struct OpenParams { int24 tickLower; int24 tickUpper; uint256 amount0Desired; uint256 amount1Desired; uint256 amount0Min; uint256 amount1Min; uint256 deadline; }",
  "function owner() view returns (address)",
  "function agent() view returns (address)",
  "function limits() view returns (uint128 capUsdc, int24 maxWidth, uint16 maxDriftBps)",
  "function tokenId() view returns (uint256)",
  "function stockIsToken0() view returns (bool)",
  "function setAgent(address agent)",
  "function setLimits(Limits limits)",
  "function deposit(uint256 stockAmount, uint256 usdcAmount)",
  "function withdraw(address token, uint256 amount)",
  "function exit(uint256 amount0Min, uint256 amount1Min, uint256 deadline)",
  "function open(OpenParams p)",
  "function close(uint256 amount0Min, uint256 amount1Min, uint256 deadline)",
  "function collect()",
  "event Opened(uint256 indexed tokenId, int24 tickLower, int24 tickUpper, uint256 stockAmount, uint256 usdcAmount)",
  "event Closed(uint256 indexed tokenId, uint256 stockAmount, uint256 usdcAmount)",
  "event FeesCollected(uint256 indexed tokenId, uint256 stockAmount, uint256 usdcAmount)",
  "error NotOwner()",
  "error NotAllowed()",
  "error BadLimits()",
  "error PositionOpen()",
  "error NoPosition()",
  "error RangeTooWide()",
  "error PriceOutsideRange()",
  "error TooFarFromFeed()",
  "error BadFeed()",
  "error OverCap()",
  "error TransfersPaused()",
  "error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)",
  "error ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed)",
])

export const factoryAbi = parseAbi([
  "struct Limits { uint128 capUsdc; int24 maxWidth; uint16 maxDriftBps; }",
  "function createVault(address agent, Limits limits) returns (address vault)",
  "function vaultOf(address owner) view returns (address)",
  "function vaults(uint256 index) view returns (address)",
  "function vaultCount() view returns (uint256)",
  "error AlreadyHasVault()",
  "error BadLimits()",
])

export const tokenAbi = parseAbi([
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function claim()",
  "function nextClaimAt(address owner) view returns (uint256)",
  "function faucetAmount() view returns (uint256)",
  "function mint(address to, uint256 amount)",
  "function newUIMultiplier() view returns (uint256)",
  "function effectiveAt() view returns (uint256)",
  "function isPaused(uint8 feature) view returns (bool)",
  "function scheduleMultiplier(uint256 newMultiplier, uint256 at)",
  "function setPaused(uint8 feature, bool paused)",
  "error ClaimedRecently(uint256 nextClaimAt)",
  "error TransfersPaused()",
  "error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)",
])

export const feedAbi = parseAbi([
  "function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)",
  "function setAnswer(int256 answer, uint256 updatedAt)",
])

/** Uniswap and Slipstream return more fields after these two; they are not needed. */
export const poolAbi = parseAbi([
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick)",
  "function liquidity() view returns (uint128)",
])

export const positionManagerAbi = parseAbi([
  "struct CollectParams { uint256 tokenId; address recipient; uint128 amount0Max; uint128 amount1Max; }",
  "function positions(uint256 tokenId) view returns (uint96 nonce, address operator, address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256 feeGrowthInside0LastX128, uint256 feeGrowthInside1LastX128, uint128 tokensOwed0, uint128 tokensOwed1)",
  "function collect(CollectParams params) payable returns (uint256 amount0, uint256 amount1)",
])

export const routerAbi = parseAbi([
  "struct ExactInputSingleParams { address tokenIn; address tokenOut; uint24 fee; address recipient; uint256 amountIn; uint256 amountOutMinimum; uint160 sqrtPriceLimitX96; }",
  "function exactInputSingle(ExactInputSingleParams params) payable returns (uint256 amountOut)",
])
