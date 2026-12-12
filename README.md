# Potoo

An agent that looks after your tokenized stock liquidity while Wall Street is closed, inside limits you set. Named after a bird that stays awake all night.

Built for the Agentic Stock Finance track of Base's Stocks Maxxing season.

> **Status:** in progress. The vault contracts and the agent are written and tested, and the agent has completed a full run on a local copy of Base Sepolia. The vault, report and replay pages are still being built, and nothing is deployed to Base Sepolia yet.

## The problem

Tokenized stocks trade around the clock, but Wall Street doesn't. On weeknights the price feed keeps updating, with gaps of several hours. At weekends it stops for about 50 hours while the pools keep trading. If you provide liquidity, the price can move away from your range while you sleep.

## How it works

You open a vault, deposit a stock and USDC, and set the limits. The first version supports one stock, Alphabet (GOOGLc). The agent then follows five rules.

| When | What the agent does |
|---|---|
| The market is open | Keeps a tight range around the feed price |
| The market is closed | Widens the range as the hours pass |
| Price drifts past your limit | Pulls out and holds the tokens |
| A split or dividend is pending | Pulls out and opens nothing new |
| Just before the open | Re-centres for the morning |

The rules are plain code: the same inputs always give the same decision. If a range is closed because of drift, the agent stays out until the next market open.

In the morning you get a report of every move and the reason for it. A language model may write the wording if a key is set, but never the numbers. Without a key, the report uses fixed sentences.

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

- Providing liquidity can lose money, and the agent doesn't change that.
- The contract checks your limits when a position opens. Pulling out later because of drift depends on the agent running.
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

The agent needs the deployed contracts, `KEEPER_PRIVATE_KEY`, `AGENT_PRIVATE_KEY` and a Postgres `DATABASE_URL`:

```sh
bun run db:migrate
bun run worker          # checks every five minutes
bun run worker --once   # checks once
```

## Code

| Path | Contents |
|---|---|
| `contracts/src/NightVault.sol` | The vault: limits, positions, withdrawals |
| `contracts/src/NightVaultFactory.sol` | Creates one vault per person |
| `contracts/test` | Unit, fuzz, hostile-agent invariant and fork tests |
| `lib/night/rules.ts` | The five rules |
| `worker` | The agent: reads, decides, checks, sends and records |
| `worker/policy.ts` | Last check before the agent signs anything |
| `app`, `components`, `lib` | Next.js app |

The interface components are adapted from [ChogQuest](https://github.com/fozagtx/ChogQuest), an earlier project of mine.
