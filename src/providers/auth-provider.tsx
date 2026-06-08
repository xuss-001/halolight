"use client"

import { Loader2 } from "lucide-react"
import { usePathname, useSearchParams } from "next/navigation"
import * as React from "react"

import { useAuthStore } from "@/stores/auth-store"
import {
  isPublicRoute as checkPublicRoute,
  isAuthRoute as checkAuthRoute,
} from "@/config/routes"

interface AuthProviderProps {
  children: React.ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { isAuthenticated, isLoading, checkAuth } = useAuthStore()
  const [isInitialized, setIsInitialized] = React.useState(false)

  const isPublicRoute = checkPublicRoute(pathname)
  const isAuthRoute = checkAuthRoute(pathname)

  React.useEffect(() => {
    const initAuth = async () => {
      try {
        await checkAuth()
      } finally {
        setIsInitialized(true)
      }
    }
    initAuth()
  }, [checkAuth])

  React.useEffect(() => {
    if (!isInitialized) return

    if (isAuthenticated && isAuthRoute) {
      window.location.href = "/"
      return
    }

    if (!isAuthenticated && !isPublicRoute) {
      const loginUrl = new URL("/login", window.location.origin)
      if (pathname !== "/") {
        loginUrl.searchParams.set("redirect", pathname)
      }
      const existingRedirect = searchParams.get("redirect")
      if (existingRedirect) {
        loginUrl.searchParams.set("redirect", existingRedirect)
      }
      window.location.href = loginUrl.toString()
    }
  }, [isInitialized, isAuthenticated, isAuthRoute, isPublicRoute, pathname, searchParams])

  const shouldShowLoading = !isInitialized || isLoading

  if (shouldShowLoading && !isPublicRoute) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">加载中...</p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
