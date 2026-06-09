import * as React from "react"

import { useAuthStore } from "@/stores/auth-store"

export function getCurrentUserId(): string {
  const state = useAuthStore.getState()
  return state.activeAccountId || state.user?.id || "anonymous"
}

export function getCurrentAccountId(): string | null {
  const state = useAuthStore.getState()
  return state.activeAccountId
}

export function createUserCacheKey(key: string): string {
  return `${getCurrentUserId()}:${key}`
}

export function subscribeToAccountChange(
  callback: (newAccountId: string, prevAccountId: string | null) => void
): () => void {
  let prevAccountId = getCurrentAccountId() || getCurrentUserId()

  const checkChange = () => {
    const newAccountId = getCurrentAccountId() || getCurrentUserId()

    if (newAccountId !== prevAccountId) {
      const oldAccountId = prevAccountId
      prevAccountId = newAccountId
      callback(newAccountId, oldAccountId)
    }
  }

  const unsubscribe = useAuthStore.subscribe(checkChange)

  checkChange()

  return () => {
    unsubscribe()
  }
}

export function useAccountChangeEffect(
  onAccountChange: (newAccountId: string, prevAccountId: string | null) => void
): void {
  const callbackRef = React.useRef(onAccountChange)
  callbackRef.current = onAccountChange

  React.useEffect(() => {
    return subscribeToAccountChange((newId, oldId) => {
      callbackRef.current(newId, oldId)
    })
  }, [])
}
