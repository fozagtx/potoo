"use client"

import { useSyncExternalStore } from "react"

import { APP_NAME } from "@/components/app-shell/nav-items"

const KEY = `${APP_NAME.toLowerCase()}:not-a-us-person`
const listeners = new Set<() => void>()
let confirmedInMemory = false // still works when storage is blocked

function read() {
  try {
    return confirmedInMemory || localStorage.getItem(KEY) === "yes"
  } catch {
    return confirmedInMemory
  }
}

export function confirmNotUsPerson() {
  confirmedInMemory = true
  try {
    localStorage.setItem(KEY, "yes")
  } catch {}
  listeners.forEach((notify) => notify())
}

/** Whether this visitor has confirmed they are not a US person. Always false on the server. */
export function useNotUsPerson() {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    read,
    () => false,
  )
}
