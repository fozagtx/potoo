"use client"

import { useEffect, useState } from "react"

import { AgentBird } from "@/components/landing/agent-bird"

/** The bird looks up and down while it waits, then settles once the account is ready. */
export function WelcomeArt({ finished }: { finished: boolean }) {
  const [look, setLook] = useState(-1)
  useEffect(() => {
    const timer = setInterval(() => setLook((l) => -l), 900)
    return () => clearInterval(timer)
  }, [])
  return <AgentBird mood={finished ? "alarm" : "watching"} look={finished ? 0 : look} className="w-44" />
}
