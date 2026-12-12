"use client"

import { useEffect, useRef } from "react"

import { useBurst } from "@/components/fx/burst"

/** Throws confetti from wherever it is placed, once, when it appears. */
export function Cheer() {
  const ref = useRef<HTMLSpanElement>(null)
  const burst = useBurst()
  useEffect(() => burst(ref.current, "epic"), [burst])
  return <span ref={ref} aria-hidden="true" className="mx-auto block size-0" />
}
