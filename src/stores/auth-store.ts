import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import {
  AccountWithToken,
  authApi,
  LoginRequest,
  RegisterRequest,
  tokenStorage,
} from "@/lib/api/client"
import { clearQueryClient } from "@/providers/query-provider"
import { usePageCacheStore } from "@/hooks/use-keep-alive"
import { useTabsStore } from "@/stores/tabs-store"
import { useDashboardStore } from "@/stores/dashboard-store"

function clearAllCaches() {
  if (typeof window === "undefined") return

  clearQueryClient()
  usePageCacheStore.getState().clearAllCache()
  useTabsStore.getState().clearTabs()
  useDashboardStore.getState().resetToDefault()

  window.scrollTo({ top: 0, left: 0 })
}

function redirectToLogin() {
  if (typeof window === "undefined") return
  window.location.href = "/login"
}

interface AuthState {
  user: AccountWithToken | null
  accounts: AccountWithToken[]
  activeAccountId: string | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  error: string | null

  // Actions
  login: (data: LoginRequest) => Promise<void>
  register: (data: RegisterRequest) => Promise<void>
  logout: () => Promise<void>
  switchAccount: (accountId: string) => Promise<void>
  loadAccounts: () => Promise<void>
  forgotPassword: (email: string) => Promise<void>
  resetPassword: (token: string, password: string) => Promise<void>
  checkAuth: () => Promise<void>
  clearError: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accounts: [],
      activeAccountId: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,
      error: null,

      login: async (data: LoginRequest) => {
        set({ isLoading: true, error: null })
        try {
          const response = await authApi.login(data)

          clearAllCaches()

          set({
            user: response.user,
            token: response.token,
            accounts: response.accounts,
            activeAccountId: response.user.id,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : "登录失败",
            isLoading: false,
          })
          throw error
        }
      },

      register: async (data: RegisterRequest) => {
        set({ isLoading: true, error: null })
        try {
          const response = await authApi.register(data)

          clearAllCaches()

          set({
            user: response.user,
            token: response.token,
            accounts: response.accounts,
            activeAccountId: response.user.id,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : "注册失败",
            isLoading: false,
          })
          throw error
        }
      },

      logout: async () => {
        set({ isLoading: true })
        try {
          await authApi.logout()
        } finally {
          clearAllCaches()
          tokenStorage.clear()
          set({
            user: null,
            token: null,
            accounts: [],
            activeAccountId: null,
            isAuthenticated: false,
            isLoading: false,
          })
          redirectToLogin()
        }
      },

      switchAccount: async (accountId: string) => {
        const account = get().accounts.find((item) => item.id === accountId)
        if (!account) {
          set({ error: "账号不存在" })
          throw new Error("账号不存在")
        }

        clearAllCaches()
        tokenStorage.setTokens(account.token)
        set({
          user: account,
          token: account.token,
          activeAccountId: account.id,
          isAuthenticated: true,
          error: null,
        })
      },

      loadAccounts: async () => {
        set({ isLoading: true })
        try {
          const accounts = await authApi.getAccounts()
          const { activeAccountId, token, user } = get()
          const nextUser =
            accounts.find((acc) => acc.id === activeAccountId) ||
            accounts.find((acc) => acc.token === token) ||
            user ||
            null

          if (nextUser) {
            tokenStorage.setTokens(nextUser.token)
            set({
              accounts,
              user: nextUser,
              activeAccountId: nextUser.id,
              token: nextUser.token,
              isAuthenticated: true,
              isLoading: false,
            })
          } else {
            clearAllCaches()
            tokenStorage.clear()
            set({
              accounts: [],
              user: null,
              activeAccountId: null,
              token: null,
              isAuthenticated: false,
              isLoading: false,
            })
            redirectToLogin()
          }
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : "加载账号失败",
            isLoading: false,
          })
        }
      },

      forgotPassword: async (email: string) => {
        set({ isLoading: true, error: null })
        try {
          await authApi.forgotPassword(email)
          set({ isLoading: false })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : "发送失败",
            isLoading: false,
          })
          throw error
        }
      },

      resetPassword: async (token: string, password: string) => {
        set({ isLoading: true, error: null })
        try {
          await authApi.resetPassword(token, password)
          set({ isLoading: false })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : "重置失败",
            isLoading: false,
          })
          throw error
        }
      },

      checkAuth: async () => {
        set({ isLoading: true })

        const token = tokenStorage.getAccessToken()
        const { accounts } = get()
        const pathname = typeof window !== "undefined" ? window.location.pathname : ""
        const isPublicOrLegal = 
          pathname.startsWith("/login") ||
          pathname.startsWith("/register") ||
          pathname.startsWith("/forgot-password") ||
          pathname.startsWith("/reset-password") ||
          pathname.startsWith("/terms") ||
          pathname.startsWith("/privacy")

        if (!token) {
          clearAllCaches()
          set({
            isAuthenticated: false,
            user: null,
            token: null,
            activeAccountId: null,
            isLoading: false,
          })
          if (!isPublicOrLegal) {
            redirectToLogin()
          }
          return
        }

        if (process.env.NEXT_PUBLIC_MOCK === "true") {
          const cachedAccount = accounts.find((acc) => acc.token === token)
          if (cachedAccount) {
            set({
              user: cachedAccount,
              token,
              activeAccountId: cachedAccount.id,
              isAuthenticated: true,
              isLoading: false,
            })
            return
          }
        }

        try {
          const response = await authApi.getCurrentUser()
          if (response?.user) {
            set({
              user: response.user,
              token: token || response.user.token || null,
              accounts: response.accounts,
              activeAccountId: response.user.id,
              isAuthenticated: true,
              isLoading: false,
            })
          } else {
            clearAllCaches()
            tokenStorage.clear()
            set({
              isAuthenticated: false,
              user: null,
              token: null,
              activeAccountId: null,
              accounts: [],
              isLoading: false,
            })
            redirectToLogin()
          }
        } catch {
          clearAllCaches()
          tokenStorage.clear()
          set({
            isAuthenticated: false,
            user: null,
            token: null,
            activeAccountId: null,
            accounts: [],
            isLoading: false,
          })
          redirectToLogin()
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        accounts: state.accounts,
        activeAccountId: state.activeAccountId,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
