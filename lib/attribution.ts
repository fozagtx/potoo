import { Attribution } from "ox/erc8021"

const code = process.env.NEXT_PUBLIC_BUILDER_CODE

/**
 * The ERC-8021 Builder Code suffix, or undefined when no code is set. Pass it on every write:
 * wagmi ignores dataSuffix in createConfig.
 */
export const dataSuffix = code ? Attribution.toDataSuffix({ codes: [code] }) : undefined
