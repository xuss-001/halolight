"use client"

import { Loader2 } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import * as React from "react"

import { useAuthStore } from "@/stores/auth-store"

interface AuthProviderProps {
  children: React.ReactNode
}

const publicRoutes = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
]

export function AuthProvider({ children }: AuthProviderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { isAuthenticated, isLoading, checkAuth } = useAuthStore()
  const [isInitialized, setIsInitialized] = React.useState(false)

  const isPublicRoute = publicRoutes.some((route) =>
    pathname.startsWith(route)
  )

  const isLegalRoute = pathname.startsWith("/terms") || pathname.startsWith("/privacy")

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

    if (isAuthenticated && isPublicRoute) {
      router.replace("/")
      return
    }

    if (!isAuthenticated && !isPublicRoute && !isLegalRoute) {
      const loginUrl = new URL("/login", window.location.origin)
      if (pathname !== "/") {
        loginUrl.searchParams.set("redirect", pathname)
      }
      const existingRedirect = searchParams.get("redirect")
      if (existingRedirect) {
        loginUrl.searchParams.set("redirect", existingRedirect)
      }
      router.replace(loginUrl.toString())
    }
  }, [isInitialized, isAuthenticated, isPublicRoute, isLegalRoute, pathname, router, searchParams])

  const shouldShowLoading = !isInitialized || isLoading

  if (shouldShowLoading && !isPublicRoute && !isLegalRoute) {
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
