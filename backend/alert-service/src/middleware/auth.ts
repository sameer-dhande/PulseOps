/**
 * JWT Authentication Middleware
 * Handles token generation, verification, and refresh
 */

import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

interface TokenPayload {
  userId: string
  email: string
  roles: string[]
  iat: number
  exp: number
}

interface RefreshTokenPayload {
  userId: string
  tokenId: string
  iat: number
  exp: number
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-min-32-chars'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h'
const REFRESH_EXPIRES_IN = process.env.REFRESH_EXPIRES_IN || '7d'
const TOKEN_REFRESH_THRESHOLD = process.env.TOKEN_REFRESH_THRESHOLD || '1h'

/**
 * Generate JWT Access Token
 */
export function generateAccessToken(userId: string, email: string, roles: string[] = ['user']): string {
  return jwt.sign(
    {
      userId,
      email,
      roles,
      iss: 'pulseops',
    },
    JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: JWT_EXPIRES_IN,
    }
  )
}

/**
 * Generate Refresh Token
 */
export function generateRefreshToken(userId: string): string {
  const tokenId = `rt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

  return jwt.sign(
    {
      userId,
      tokenId,
      iss: 'pulseops',
    },
    JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: REFRESH_EXPIRES_IN,
    }
  )
}

/**
 * Verify and decode JWT token
 */
export function verifyToken(token: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'pulseops',
    }) as TokenPayload

    return decoded
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token expired')
    } else if (error.name === 'JsonWebTokenError') {
      throw new Error('Invalid token')
    }
    throw error
  }
}

/**
 * Extract token from Authorization header
 */
export function extractToken(authHeader?: string): string {
  if (!authHeader) {
    throw new Error('Missing authorization header')
  }

  const parts = authHeader.split(' ')
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    throw new Error('Invalid authorization header format')
  }

  return parts[1]
}

/**
 * Middleware: Verify JWT token
 */
export function authMiddleware() {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = extractToken(req.get('authorization'))
      const decoded = verifyToken(token)

      req.user = decoded as any
      next()
    } catch (error: any) {
      const statusCode = error.message === 'Token expired' ? 401 : 401
      return res.status(statusCode).json({ error: error.message })
    }
  }
}

/**
 * Middleware: Require specific role(s)
 */
export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const userRoles = req.user?.roles || []
    const hasRequiredRole = allowedRoles.some((role) => userRoles.includes(role))

    if (!hasRequiredRole) {
      return res.status(403).json({
        error: 'Forbidden: Insufficient permissions',
        required_roles: allowedRoles,
      })
    }

    next()
  }
}

/**
 * Middleware: Optional authentication (doesn't fail if no token)
 */
export function optionalAuth() {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.get('authorization')
      if (authHeader) {
        const token = extractToken(authHeader)
        const decoded = verifyToken(token)
        req.user = decoded as any
      }
    } catch (error) {
      // Silently continue without authentication
    }
    next()
  }
}

/**
 * Middleware: API Key authentication
 */
export function apiKeyAuth() {
  return (req: Request, res: Response, next: NextFunction) => {
    const apiKey = req.get('x-api-key')
    const expectedApiKey = process.env.API_KEY

    if (!apiKey || apiKey !== expectedApiKey) {
      return res.status(401).json({ error: 'Invalid API key' })
    }

    req.user = { userId: 'api_client', email: 'api@pulseops.io', roles: ['api'] }
    next()
  }
}

/**
 * Refresh token endpoint handler
 */
export async function refreshTokenHandler(req: Request, res: Response) {
  try {
    const { refreshToken } = req.body

    if (!refreshToken) {
      return res.status(400).json({ error: 'Missing refresh token' })
    }

    const decoded = jwt.verify(refreshToken, JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'pulseops',
    }) as RefreshTokenPayload

    const newAccessToken = generateAccessToken(decoded.userId, '', ['user'])
    const newRefreshToken = generateRefreshToken(decoded.userId)

    res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresIn: JWT_EXPIRES_IN,
    })
  } catch (error: any) {
    res.status(401).json({ error: 'Invalid refresh token' })
  }
}

/**
 * Logout handler - invalidate refresh tokens
 */
export async function logoutHandler(req: Request, res: Response) {
  const userId = req.user?.userId

  if (!userId) {
    return res.status(401).json({ error: 'Not authenticated' })
  }

  // In production, mark token as invalid in Redis/database
  res.json({ success: true, message: 'Logged out successfully' })
}

export default {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  extractToken,
  authMiddleware,
  requireRole,
  optionalAuth,
  apiKeyAuth,
  refreshTokenHandler,
  logoutHandler,
}
