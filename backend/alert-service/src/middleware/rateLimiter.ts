/**
 * Redis-Backed Rate Limiting Middleware
 * Supports multiple strategies: IP-based, user-based, endpoint-specific, burst, tiered
 */

import { Request, Response, NextFunction } from 'express'
import redis from 'redis'

interface RateLimitConfig {
  windowMs: number
  maxRequests: number
  keyPrefix: string
}

type RateLimitStrategy = 'ip' | 'user' | 'endpoint' | 'burst' | 'tiered'

export class RateLimiter {
  private client: redis.RedisClient
  private configs = new Map<string, RateLimitConfig>()

  constructor(redisClient: redis.RedisClient) {
    this.client = redisClient
  }

  /**
   * Check if request is allowed
   */
  async isAllowed(key: string, maxRequests: number, windowMs: number): Promise<boolean> {
    const now = Date.now()
    const windowStart = now - windowMs

    try {
      const count = await this.client.zcount(key, windowStart, now)
      if (count < maxRequests) {
        await this.client.zadd(key, now, `${now}-${Math.random()}`)
        await this.client.expire(key, Math.ceil(windowMs / 1000))
        return true
      }
      return false
    } catch (error) {
      console.error('Rate limit check error:', error)
      return true // Fail open to prevent service outage
    }
  }

  /**
   * Get current request count and reset time
   */
  async getStatus(key: string, windowMs: number): Promise<{ limit: number; remaining: number; reset: number }> {
    const now = Date.now()
    const windowStart = now - windowMs

    const count = await this.client.zcount(key, windowStart, now)
    const ttl = await this.client.ttl(key)

    return {
      limit: 0, // Set by specific strategy
      remaining: Math.max(0, 0 - count),
      reset: now + (ttl * 1000),
    }
  }

  /**
   * Reset counter for key
   */
  async reset(key: string): Promise<void> {
    await this.client.del(key)
  }

  /**
   * Clean up resources
   */
  async disconnect(): Promise<void> {
    // Redis client cleanup handled by application
  }
}

/**
 * IP-based rate limiter (100 requests per minute)
 */
export function createIpRateLimiter(
  limiter: RateLimiter,
  maxRequests = 100,
  windowMs = 60000
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.connection.remoteAddress || 'unknown'
    const key = `rate-limit:ip:${ip}`

    const allowed = await limiter.isAllowed(key, maxRequests, windowMs)

    res.setHeader('RateLimit-Limit', maxRequests)
    res.setHeader('RateLimit-Remaining', maxRequests - 1)
    res.setHeader('RateLimit-Reset', Math.ceil((Date.now() + windowMs) / 1000))

    if (!allowed) {
      return res.status(429).json({
        error: 'Too many requests',
        limit: maxRequests,
        window_ms: windowMs,
        retry_after: Math.ceil(windowMs / 1000),
      })
    }

    next()
  }
}

/**
 * User-based rate limiter (1000 requests per hour)
 */
export function createUserRateLimiter(
  limiter: RateLimiter,
  maxRequests = 1000,
  windowMs = 3600000
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.userId || 'anonymous'
    const key = `rate-limit:user:${userId}`

    const allowed = await limiter.isAllowed(key, maxRequests, windowMs)

    res.setHeader('RateLimit-Limit', maxRequests)
    res.setHeader('RateLimit-Remaining', maxRequests - 1)
    res.setHeader('RateLimit-Reset', Math.ceil((Date.now() + windowMs) / 1000))

    if (!allowed) {
      return res.status(429).json({
        error: 'User rate limit exceeded',
        limit: maxRequests,
        window_ms: windowMs,
      })
    }

    next()
  }
}

/**
 * Endpoint-specific rate limiter
 */
export function createEndpointRateLimiter(
  limiter: RateLimiter,
  endpoint: string,
  maxRequests = 500,
  windowMs = 60000
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.userId || req.ip || 'anonymous'
    const key = `rate-limit:endpoint:${endpoint}:${userId}`

    const allowed = await limiter.isAllowed(key, maxRequests, windowMs)

    if (!allowed) {
      return res.status(429).json({
        error: `Rate limit for ${endpoint} exceeded`,
        limit: maxRequests,
        window_ms: windowMs,
      })
    }

    next()
  }
}

/**
 * Burst limiter (10 requests per second)
 */
export function createBurstLimiter(limiter: RateLimiter, maxRequests = 10, windowMs = 1000) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.userId || req.ip || 'anonymous'
    const key = `rate-limit:burst:${userId}`

    const allowed = await limiter.isAllowed(key, maxRequests, windowMs)

    if (!allowed) {
      return res.status(429).json({
        error: 'Request rate is too high',
        limit: maxRequests,
        window_seconds: windowMs / 1000,
      })
    }

    next()
  }
}

/**
 * Tiered rate limiter (Free/Premium/Enterprise)
 */
export function createTieredRateLimiter(limiter: RateLimiter) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user || { tier: 'free' }
    let maxRequests = 100
    let windowMs = 60000

    switch (user.tier) {
      case 'premium':
        maxRequests = 1000
        break
      case 'enterprise':
        maxRequests = 10000
        break
      case 'free':
      default:
        maxRequests = 100
    }

    const key = `rate-limit:tiered:${user.userId || req.ip}`
    const allowed = await limiter.isAllowed(key, maxRequests, windowMs)

    res.setHeader('RateLimit-Limit', maxRequests)
    res.setHeader('RateLimit-Remaining', maxRequests - 1)
    res.setHeader('RateLimit-Reset', Math.ceil((Date.now() + windowMs) / 1000))

    if (!allowed) {
      return res.status(429).json({
        error: 'Rate limit exceeded',
        tier: user.tier,
        limit: maxRequests,
        window_ms: windowMs,
        upgrade: 'Visit /api/plans to upgrade',
      })
    }

    next()
  }
}

export default {
  RateLimiter,
  createIpRateLimiter,
  createUserRateLimiter,
  createEndpointRateLimiter,
  createBurstLimiter,
  createTieredRateLimiter,
}
