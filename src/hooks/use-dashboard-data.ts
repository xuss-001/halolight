import { useQuery, useQueryClient } from "@tanstack/react-query"
import * as React from "react"

import { tokenStorage } from "@/lib/api/client"
import { useAuthStore } from "@/stores/auth-store"

type ApiResponse<T> = { code: number; message: string; data: T }

const IS_MOCK_MODE = process.env.NEXT_PUBLIC_MOCK === "true"

const getUserId = () => {
  const state = useAuthStore.getState()
  return state.user?.id || "anonymous"
}

// 查询键工厂 - 动态包含用户ID
const getQueryKey = (type: string) => ["dashboard", getUserId(), type] as const

async function fetcher<T>(url: string): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  }

  // 真实模式下添加 Authorization 头
  if (!IS_MOCK_MODE) {
    const token = tokenStorage.getAccessToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  const res = await fetch(url, { headers })

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`)
  }

  const json = (await res.json()) as ApiResponse<T> | T

  // 支持包装和非包装两种格式
  if (typeof json === "object" && json && "code" in json && "data" in json) {
    return (json as ApiResponse<T>).data
  }
  return json as T
}

export interface DashboardStats {
  totalUsers: number
  totalRevenue: number
  totalOrders: number
  conversionRate: number
  userGrowth: number
  revenueGrowth: number
  orderGrowth: number
  rateGrowth: number
}

export function useDashboardStats() {
  const userId = getUserId()
  return useQuery({
    queryKey: ["dashboard", userId, "stats"],
    queryFn: () => fetcher<DashboardStats>("/api/dashboard/stats"),
  })
}

export function useDashboardVisits() {
  const userId = getUserId()
  return useQuery({
    queryKey: ["dashboard", userId, "visits"],
    queryFn: () => fetcher<Array<{ date: string; visits: number; uniqueVisitors: number; pageViews: number }>>(
      "/api/dashboard/visits"
    ),
  })
}

export function useDashboardSales() {
  const userId = getUserId()
  return useQuery({
    queryKey: ["dashboard", userId, "sales"],
    queryFn: () => fetcher<Array<{ month: string; sales: number; profit: number }>>("/api/dashboard/sales"),
  })
}

export function useDashboardPie() {
  const userId = getUserId()
  return useQuery({
    queryKey: ["dashboard", userId, "pie"],
    queryFn: () => fetcher<Array<{ name: string; value: number }>>("/api/dashboard/pie"),
  })
}

export function useDashboardTasks() {
  const userId = getUserId()
  return useQuery({
    queryKey: ["dashboard", userId, "tasks"],
    queryFn: () => fetcher<Array<{ id: string; title: string; status: "pending" | "in_progress" | "done" }>>(
      "/api/dashboard/tasks"
    ),
  })
}

export function useDashboardNotifications() {
  const userId = getUserId()
  return useQuery({
    queryKey: ["dashboard", userId, "notifications"],
    queryFn: () => fetcher<Array<{ id: string; title: string; type: string; time: string }>>("/api/notifications"),
  })
}

export function useDashboardUsers() {
  const userId = getUserId()
  return useQuery({
    queryKey: ["dashboard", userId, "users"],
    queryFn: async () => {
      const data = await fetcher<{ data?: Array<{ name: string; email: string }> }>("/api/users")
      // 支持两种格式：{ data: [...] } 或 { list: [...] } 或直接数组
      if (Array.isArray(data)) return data
      return Array.isArray(data?.data) ? data.data : []
    },
  })
}

export function useDashboardCalendar() {
  const userId = getUserId()
  return useQuery({
    queryKey: ["dashboard", userId, "calendar"],
    queryFn: () => fetcher<Array<{ id: string; title: string; start: string; end?: string }>>(
      "/api/calendar/events"
    ),
  })
}

export function useDashboardRefresh() {
  const qc = useQueryClient()
  const userId = getUserId()
  const refresh = async () => {
    await qc.invalidateQueries({
      predicate: (query) =>
        Array.isArray(query.queryKey) &&
        query.queryKey[0] === "dashboard" &&
        query.queryKey[1] === userId,
    })
  }
  return refresh
}

// Hook: 监听用户变化，清理查询缓存
export function useClearQueryCacheOnUserChange() {
  const qc = useQueryClient()
  const prevUserIdRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    const checkUserChange = () => {
      const currentUserId = getUserId()
      if (prevUserIdRef.current && prevUserIdRef.current !== currentUserId) {
        // 清理所有查询缓存
        qc.clear()
      }
      prevUserIdRef.current = currentUserId
    }

    const unsubscribe = useAuthStore.subscribe(checkUserChange)
    return unsubscribe
  }, [qc])
}
