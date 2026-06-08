import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

import {
  isAuthRoute as checkAuthRoute,
  isPublicRoute as checkPublicRoute,
} from "@/config/routes"

/**
 * 安全响应头配置
 * 包含 CSP、XSS 防护、点击劫持防护等
 */
function addSecurityHeaders(response: NextResponse): NextResponse {
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https: wss:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ")

  response.headers.set("Content-Security-Policy", csp)
  response.headers.set("X-Content-Type-Options", "nosniff")
  response.headers.set("X-Frame-Options", "DENY")
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  response.headers.set("X-XSS-Protection", "1; mode=block")
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=()"
  )
  response.headers.set(
    "Cache-Control",
    "private, no-cache, no-store, max-age=0, must-revalidate"
  )

  return response
}

/**
 * 清除所有认证相关的 cookie
 */
function clearAuthCookies(response: NextResponse): NextResponse {
  response.cookies.delete("accessToken")
  response.cookies.delete("refreshToken")
  response.cookies.delete("token")
  response.cookies.delete("tokenExpiresAt")
  return response
}

/**
 * 检查 token 是否有效
 * 1. 检查 token 是否存在
 * 2. 检查 token 过期时间戳是否存在且未过期
 */
function isTokenValid(request: NextRequest): boolean {
  const token =
    request.cookies.get("accessToken")?.value ||
    request.cookies.get("token")?.value

  if (!token) return false

  const expiresAtStr = request.cookies.get("tokenExpiresAt")?.value
  if (!expiresAtStr) return false

  const expiresAt = parseInt(expiresAtStr, 10)
  if (isNaN(expiresAt)) return false

  const now = Math.floor(Date.now() / 1000)
  return now < expiresAt
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isPublicRoute = checkPublicRoute(pathname)
  const isAuthRoute = checkAuthRoute(pathname)
  const hasValidToken = isTokenValid(request)
  const hasTokenCookie =
    request.cookies.has("accessToken") || request.cookies.has("token")

  // 如果有 token cookie 但已过期，清除所有 cookie 并重定向到登录页
  if (hasTokenCookie && !hasValidToken && !isPublicRoute) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("redirect", pathname)
    const response = NextResponse.redirect(loginUrl)
    clearAuthCookies(response)
    return addSecurityHeaders(response)
  }

  // 如果用户已登录（token 有效）且尝试访问认证页面，重定向到首页
  if (hasValidToken && isAuthRoute) {
    const response = NextResponse.redirect(new URL("/", request.url))
    return addSecurityHeaders(response)
  }

  // 如果用户未登录且尝试访问受保护页面，重定向到登录页
  if (!hasValidToken && !isPublicRoute) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("redirect", pathname)
    const response = NextResponse.redirect(loginUrl)
    clearAuthCookies(response)
    return addSecurityHeaders(response)
  }

  const response = NextResponse.next()
  return addSecurityHeaders(response)
}

export const config = {
  matcher: [
    /*
     * 匹配所有路径除了:
     * - api 路由
     * - _next 静态文件
     * - _next 图片优化
     * - favicon.ico
     * - 静态文件 (images, etc.)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*|_next).*)",
  ],
}
