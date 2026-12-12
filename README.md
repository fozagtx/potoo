# Potoo

Potoo helps you earn on stocks while you sleep. It puts your money where people trade stock tokens, so you earn a cut of each trade. If the price goes wrong, even at 3am on a Sunday, it pulls your money out.

**Try it:** https://getpotoo.vercel.app

## An example

1. On Friday you put $1,000 into a trading pool for Alphabet (Google) stock. Other people trade against your money and you earn a small fee each time.
2. The stock market closes for the weekend, but the pool stays open.
3. On Sunday at 3am, bad news comes out. Traders start selling Alphabet into the pool, and your money is buying it from them at a price that keeps getting worse.
4. You are asleep. **Potoo isn't.** It checks every five minutes, sees that the pool is now too far from the last official price, and takes your money out.
5. On Monday you read what happened. Potoo goes back in when the market opens.

## What you control

- **How much** Potoo may use, for example $1,000.
- **How far** the pool may be from the official price before Potoo pulls out, for example 1.5%.
- **Your money.** It sits in a vault only you can withdraw from. Potoo can move it into the pool and back, and nowhere else.

## Is this real money?

Not yet. Potoo runs on Base Sepolia, a test network where the money is free and worth nothing. It uses real Alphabet prices, copied from the live market. The first version supports Alphabet only.

## The five rules

| When | What Potoo does |
|---|---|
| The stock market is open | Keeps your money working close to the current price |
| The stock market is closed | Covers a wider range of prices, because they can jump |
| The pool is further from the official price than your limit | Takes your money out and waits for the next market open |
| A stock split or dividend is coming | Takes your money out and stays out |
| Just before the market opens | Gets back in position for the day |

The rules are plain code: the same situation always gets the same decision. [OpenServ](https://docs.openserv.ai) writes the morning report in plain words when `SERV_API_KEY` is set. It never decides anything and never writes the numbers.

## Contracts on Base Sepolia

| Contract | Address |
|---|---|
| Creates your vault | [0x7480D6b62dFEf861BEc3E597E5dA050E81ceb619](https://sepolia.basescan.org/address/0x7480D6b62dFEf861BEc3E597E5dA050E81ceb619) |
| Trading pool | [0x16D51fB6a1562a735d4038CAB3a878533381f367](https://sepolia.basescan.org/address/0x16D51fB6a1562a735d4038CAB3a878533381f367) |

The rest of the addresses are in [deployments/84532.json](deployments/84532.json).

Built for the Agentic Stock Finance track of Base's Stocks Maxxing contest.

## What the agent can and can't do

The vault contract enforces this, so it doesn't depend on the agent behaving.

| | Agent | You |
|---|---|---|
| Open a position in the one approved pool, within your limits | Yes | Yes |
| Close it, or collect fees into the vault | Yes | Yes |
| Change the limits | No | Yes |
| Withdraw | No | Yes |
| Replace or switch off the agent | No | Yes |

Your limits are the most a position may be worth, the widest range, and how far the pool may be from the feed when a position opens. You can close and withdraw everything in one transaction without the agent.

## Limits to know

- You can still lose money in a trading pool. Potoo lowers one risk, it doesn't remove it.
- If Potoo's server is down, it can't pull your money out. You can always do that yourself.
- The contracts have not had an outside audit.
- It is not available to people in the United States.

## What is real and what is a test

| Part | Source |
|---|---|
| Prices in the app | Live from Chainlink feeds and Aerodrome pools on Base mainnet |
| Tokens in the demo | Free test tokens on Base Sepolia |
| Pools in the demo | Uniswap V3 on Base Sepolia, because Aerodrome isn't there |
| Aerodrome support | A separate vault version, with tests against a fork of Base mainnet |

## Run it

You need [Bun](https://bun.sh) 1.3 and [Foundry](https://getfoundry.sh) 1.9 or newer.

```sh
git clone --recurse-submodules https://github.com/fozagtx/potoo.git
cd potoo
bun install
cp .env.example .env
bun run dev
```

Open http://localhost:3002. The app runs without any keys.

```sh
bun run test                    # rules, agent and report
set -a; . ./.env; set +a
bun run contracts:test          # unit, fuzz and invariant tests
FORK=1 bun run contracts:test   # also opens and closes a position on a fork of Base mainnet
```

## Code

| Path | Contents |
|---|---|
| `contracts/src/NightVault.sol` | The vault: limits, positions, withdrawals |
| `contracts/src/NightVaultFactory.sol` | Creates one vault per person |
| `contracts/test` | Unit, fuzz, hostile-agent invariant and fork tests |
| `lib/night/rules.ts` | The five rules |
| `worker` | The agent: reads, decides, checks, sends and records |
| `app/api/agent/run` | Runs the agent once on the live site, for the scheduler only |
| `worker/policy.ts` | Last check before the agent signs anything |
| `app`, `components`, `lib` | Next.js app |

The interface components are adapted from [ChogQuest](https://github.com/fozagtx/ChogQuest), an earlier project of mine.

The landing page grids and cards are adapted from [VengeanceUI](https://github.com/Ashutoshx7/VengeanceUI) (MIT).
