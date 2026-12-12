"use client"

import { useQuery } from "@tanstack/react-query"

import type { Quote } from "@/lib/stocks"

/** Starts from the prices the page was made with, then keeps them fresh while the page is open. */
export function useLiveQuotes(initial: Quote[] | null): Quote[] | null {
  const { data } = useQuery({
    queryKey: ["prices"],
    queryFn: async (): Promise<Quote[]> => {
      const response = await fetch("/api/prices")
      if (!response.ok) throw new Error(`/api/prices answered ${response.status}`)
      return response.json()
    },
    placeholderData: initial ?? undefined,
    refetchInterval: 30_000,
  })
  return data ?? initial
}
