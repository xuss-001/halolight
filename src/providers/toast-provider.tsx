"use client"

import * as React from "react"
import { create } from "zustand"

import { cn } from "@/lib/utils"

// ============================================================================
// 类型定义
// ============================================================================

type ToastType = "success" | "error" | "info" | "warning"

interface Toast {
  id: string
  type: ToastType
  message: string
  description?: string
  duration?: number
}

interface ToastState {
  toasts: Toast[]
  addToast: (toast: Omit<Toast, "id">) => string
  removeToast: (id: string) => void
  clearAll: () => void
}

// ============================================================================
// Toast Store (Zustand)
// ============================================================================

const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],

  addToast: (toast) => {
    const id = Math.random().toString(36).slice(2)
    const newToast: Toast = {
      id,
      duration: 3000,
      ...toast,
    }

    set({ toasts: [...get().toasts, newToast] })

    if (newToast.duration && newToast.duration > 0) {
      setTimeout(() => {
        get().removeToast(id)
      }, newToast.duration)
    }

    return id
  },

  removeToast: (id) => {
    set({ toasts: get().toasts.filter((t) => t.id !== id) })
  },

  clearAll: () => {
    set({ toasts: [] })
  },
}))

// ============================================================================
// Toast Hook
// ============================================================================

export function useToast() {
  const { addToast, removeToast, clearAll } = useToastStore()

  return React.useMemo(
    () => ({
      toast: (message: string, options?: Partial<Omit<Toast, "id" | "message">>) =>
        addToast({ message, ...options }),
      success: (message: string, description?: string) =>
        addToast({ message, description, type: "success" }),
      error: (message: string, description?: string) =>
        addToast({ message, description, type: "error", duration: 5000 }),
      info: (message: string, description?: string) =>
        addToast({ message, description, type: "info" }),
      warning: (message: string, description?: string) =>
        addToast({ message, description, type: "warning" }),
      remove: removeToast,
      clearAll,
    }),
    [addToast, removeToast, clearAll]
  )
}

// ============================================================================
// Toast 组件
// ============================================================================

interface ToastItemProps {
  toast: Toast
  onClose: () => void
}

function ToastItem({ toast, onClose }: ToastItemProps) {
  const icons = {
    success: "✓",
    error: "✕",
    warning: "⚠",
    info: "ℹ",
  }

  const colors = {
    success: "bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-200",
    error: "bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-200",
    warning: "bg-yellow-50 border-yellow-200 text-yellow-800 dark:bg-yellow-900/20 dark:border-yellow-800 dark:text-yellow-200",
    info: "bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-200",
  }

  const iconColors = {
    success: "bg-green-100 text-green-600 dark:bg-green-800 dark:text-green-200",
    error: "bg-red-100 text-red-600 dark:bg-red-800 dark:text-red-200",
    warning: "bg-yellow-100 text-yellow-600 dark:bg-yellow-800 dark:text-yellow-200",
    info: "bg-blue-100 text-blue-600 dark:bg-blue-800 dark:text-blue-200",
  }

  return (
    <div
      className={cn(
        "pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-lg border p-4 shadow-lg",
        colors[toast.type]
      )}
    >
      <div
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold",
          iconColors[toast.type]
        )}
      >
        {icons[toast.type]}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">{toast.message}</p>
        {toast.description && (
          <p className="mt-1 text-sm opacity-80">{toast.description}</p>
        )}
      </div>
      <button
        onClick={onClose}
        className="opacity-60 hover:opacity-100 transition-opacity"
        aria-label="关闭"
      >
        <svg
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  )
}

// ============================================================================
// Toast 容器组件
// ============================================================================

export function Toaster() {
  const toasts = useToastStore((state) => state.toasts)
  const removeToast = useToastStore((state) => state.removeToast)

  return (
    <div className="fixed top-4 right-4 z-[100] flex w-full flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          toast={toast}
          onClose={() => removeToast(toast.id)}
        />
      ))}
    </div>
  )
}

// ============================================================================
// Toast Provider
// ============================================================================

export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster />
    </>
  )
}
