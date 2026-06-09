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

  const selector = (state: ReturnType<typeof useAuthStore.getState>) => [
    state.activeAccountId,
    state.user?.id,
    state.accounts,
  ] as const

  const checkChange = () => {
    const newAccountId = getCurrentAccountId() || getCurrentUserId()

    if (newAccountId !== prevAccountId) {
      const oldAccountId = prevAccountId
      prevAccountId = newAccountId
      callback(newAccountId, oldAccountId)
    }
  }

  const unsubscribe = useAuthStore.subscribe(checkChange, selector, {
    equalityFn: (a, b) => a[0] === b[0] && a[1] === b[1],
  })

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

// 清理指定用户的 localStorage 数据
function clearUserStorage(userId: string): void {
  if (typeof window === "undefined" || !window.localStorage) return

  const storage = window.localStorage
  const keysToRemove: string[] = []

  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key && key.includes(userId)) {
      keysToRemove.push(key)
    }
  }

  keysToRemove.forEach((key) => storage.removeItem(key))
}

// 清理不属于当前用户的旧 persist 数据
export function cleanupOrphanedStorage(): void {
  if (typeof window === "undefined" || !window.localStorage) return

  const currentUserId = getCurrentUserId()
  const storage = window.localStorage
  const knownPrefixes = ["dashboard-storage-", "tabs-storage-"]
  const keysToRemove: string[] = []

  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (!key) continue

    for (const prefix of knownPrefixes) {
      if (key.startsWith(prefix)) {
        const keyUserId = key.slice(prefix.length)
        if (keyUserId !== currentUserId) {
          keysToRemove.push(key)
        }
        break
      }
    }
  }

  keysToRemove.forEach((key) => storage.removeItem(key))
}

// 在账号切换时清理旧账号数据
export function setupStorageCleanup(): () => void {
  return subscribeToAccountChange((_, prevAccountId) => {
    if (prevAccountId) {
      clearUserStorage(prevAccountId)
    }
  })
}
