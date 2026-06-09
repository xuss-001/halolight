import { useTheme } from "next-themes"
import * as React from "react"

type ChartPalette = {
  primary: string
  secondary: string
  tertiary: string
  quaternary: string
  quinary: string
  positive: string
  negative: string
}

const fallback: ChartPalette = {
  primary: "oklch(var(--chart-1))",
  secondary: "oklch(var(--chart-2))",
  tertiary: "oklch(var(--chart-3))",
  quaternary: "oklch(var(--chart-4))",
  quinary: "oklch(var(--chart-5))",
  positive: "oklch(var(--chart-1))",
  negative: "oklch(var(--chart-5))",
}

export function useChartPalette(): ChartPalette {
  const { resolvedTheme } = useTheme()
  const [palette, setPalette] = React.useState<ChartPalette>(fallback)
  const debounceTimerRef = React.useRef<NodeJS.Timeout | null>(null)
  const observerRef = React.useRef<MutationObserver | null>(null)

  const readPalette = React.useCallback((): ChartPalette => {
    if (typeof window === "undefined") return fallback
    const root = getComputedStyle(document.documentElement)
    const read = (key: string, fb: string) => root.getPropertyValue(key).trim() || fb
    return {
      primary: read("--chart-1", fallback.primary),
      secondary: read("--chart-2", fallback.secondary),
      tertiary: read("--chart-3", fallback.tertiary),
      quaternary: read("--chart-4", fallback.quaternary),
      quinary: read("--chart-5", fallback.quinary),
      positive: read("--chart-1", fallback.positive),
      negative: read("--chart-5", fallback.negative),
    }
  }, [])

  const scheduleUpdate = React.useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = setTimeout(() => {
      setPalette(readPalette())
    }, 50)
  }, [readPalette])

  React.useEffect(() => {
    if (typeof window === "undefined") return

    setPalette(readPalette())

    if (!observerRef.current) {
      observerRef.current = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === "attributes") {
            scheduleUpdate()
            break
          }
        }
      })
      observerRef.current.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class", "data-skin"],
      })
    }

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [readPalette, scheduleUpdate])

  React.useEffect(() => {
    scheduleUpdate()
  }, [resolvedTheme, scheduleUpdate])

  return palette
}
