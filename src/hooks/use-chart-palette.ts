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
  const [palette, setPalette] = React.useState<ChartPalette>(fallback)
  const animationFrameRef = React.useRef<number | null>(null)
  const observerRef = React.useRef<MutationObserver | null>(null)
  const paletteRef = React.useRef<ChartPalette>(fallback)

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

  const isPaletteEqual = React.useCallback((a: ChartPalette, b: ChartPalette): boolean => {
    return (
      a.primary === b.primary &&
      a.secondary === b.secondary &&
      a.tertiary === b.tertiary &&
      a.quaternary === b.quaternary &&
      a.quinary === b.quinary &&
      a.positive === b.positive &&
      a.negative === b.negative
    )
  }, [])

  const scheduleUpdate = React.useCallback(() => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current)
    }
    animationFrameRef.current = requestAnimationFrame(() => {
      const newPalette = readPalette()
      if (!isPaletteEqual(paletteRef.current, newPalette)) {
        paletteRef.current = newPalette
        setPalette(newPalette)
      }
      animationFrameRef.current = null
    })
  }, [readPalette, isPaletteEqual])

  React.useEffect(() => {
    if (typeof window === "undefined") return

    const initialPalette = readPalette()
    paletteRef.current = initialPalette
    setPalette(initialPalette)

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
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [readPalette, scheduleUpdate])

  return palette
}
