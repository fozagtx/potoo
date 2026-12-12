"use client"

import { usePrivy } from "@privy-io/react-auth"
import { useRouter } from "next/navigation"
import { useEffect, useRef } from "react"

/** The moment someone signs in, take them to the loading page, wherever on the site they were. */
export function AfterSignIn() {
  const { ready, authenticated } = usePrivy()
  const router = useRouter()
  const wasSignedOut = useRef(false)
  useEffect(() => {
    if (!ready) return
    if (!authenticated) wasSignedOut.current = true
    else if (wasSignedOut.current) {
      wasSignedOut.current = false
      const path = window.location.pathname
      router.push(`/welcome?next=${encodeURIComponent(path.startsWith("/app") ? path : "/app")}`)
    }
  }, [ready, authenticated, router])
  return null
}
