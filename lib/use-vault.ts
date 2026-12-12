"use client"

import { useQuery } from "@tanstack/react-query"
import { useSyncExternalStore } from "react"
import { zeroAddress, type Address, type PublicClient } from "viem"
import { useAccount, usePublicClient, useReadContract } from "wagmi"
import { baseSepolia } from "wagmi/chains"

import { factoryAbi } from "./abi"
import { contracts } from "./contracts"
import type { Heartbeat } from "./db/store"
import type { ReportText } from "./db/schema"
import type { LogEntry } from "./night/log"
import { readVault } from "./night/vault"

/** The connected wallet's vault: undefined while loading, null when there is none (or nothing is deployed). */
export function useVaultAddress() {
  const { address } = useAccount()
  const query = useReadContract({
    address: contracts?.factory, abi: factoryAbi, functionName: "vaultOf", args: [address ?? zeroAddress],
    chainId: baseSepolia.id, query: { enabled: Boolean(contracts && address) },
  })
  const vault: Address | null | undefined = !contracts ? null : query.data === zeroAddress ? null : query.data
  return { vault, isError: query.isError }
}

/** Limits, idle tokens, position, unclaimed fees and prices, straight from Base Sepolia. */
export function useVault() {
  const { vault, isError } = useVaultAddress()
  const client = usePublicClient({ chainId: baseSepolia.id })
  const query = useQuery({
    queryKey: ["vault", vault],
    queryFn: () => readVault(client as PublicClient, contracts!, vault!),
    enabled: Boolean(vault && client && contracts),
    refetchInterval: 30_000,
  })
  return { address: vault, state: query.data, isError: isError || query.isError }
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response.json()
}

/** The worker should check in every five minutes. After this long we say it is offline. */
const OFFLINE_AFTER = 12 * 60

/** What the worker last did, and whether it is still running. */
export function useWorker(vault: Address | null | undefined) {
  const query = useQuery({
    queryKey: ["worker", vault],
    queryFn: () => getJson<{ beat: Heartbeat | null; latest: LogEntry | null; now: number }>(`/api/status${vault ? `?vault=${vault}` : ""}`),
    refetchInterval: 60_000,
  })
  const beat = query.data?.beat
  const secondsAgo = query.data && beat ? query.data.now - beat.at : undefined
  return {
    latest: query.data?.latest ?? null,
    secondsAgo,
    offline: query.data ? secondsAgo === undefined || secondsAgo > OFFLINE_AFTER : undefined,
    isError: query.isError,
  }
}

export function useNightReport(vault: Address | null | undefined, at: number | null) {
  return useQuery({
    queryKey: ["report", vault, at],
    queryFn: () => getJson<{ night: { close: number; open: number }; entries: LogEntry[]; text: ReportText | null; now: number }>(`/api/report?vault=${vault}${at ? `&at=${at}` : ""}`),
    enabled: Boolean(vault),
  })
}

function everyMinute(notify: () => void) {
  const timer = setInterval(notify, 60_000)
  return () => clearInterval(timer)
}

/** The current time in whole minutes, as unix seconds. Undefined on the server. */
export const useNow = (): number | undefined =>
  useSyncExternalStore(everyMinute, () => Math.floor(Date.now() / 60_000) * 60, () => undefined)
