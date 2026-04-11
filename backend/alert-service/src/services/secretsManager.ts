/**
 * Secrets Management Service
 * Handles secure storage and retrieval of sensitive credentials
 */

import crypto from 'crypto'

interface SecretConfig {
  provider: 'env' | '.env' | 'vault'
  vaultAddr?: string
  vaultToken?: string
}

export abstract class SecretsManager {
  abstract getSecret(key: string): Promise<string | undefined>
  abstract setSecret(key: string, value: string): Promise<void>
  abstract deleteSecret(key: string): Promise<void>
  abstract listSecrets(): Promise<string[]>
}

/**
 * Environment Variable Secrets Manager (Default)
 */
export class EnvSecretsManager extends SecretsManager {
  private secrets: Map<string, string>

  constructor() {
    super()
    this.secrets = new Map(Object.entries(process.env))
  }

  async getSecret(key: string): Promise<string | undefined> {
    return this.secrets.get(key)
  }

  async setSecret(key: string, value: string): Promise<void> {
    this.secrets.set(key, value)
    process.env[key] = value
  }

  async deleteSecret(key: string): Promise<void> {
    this.secrets.delete(key)
    delete process.env[key]
  }

  async listSecrets(): Promise<string[]> {
    return Array.from(this.secrets.keys())
  }
}

/**
 * Get SecretsManager instance
 */
export function getSecretsManager(config: SecretConfig = { provider: 'env' }): SecretsManager {
  switch (config.provider) {
    case 'env':
    case '.env':
      return new EnvSecretsManager()
    default:
      return new EnvSecretsManager()
  }
}

/**
 * Encryption/Decryption utilities
 */
export class CryptoUtils {
  private algorithm = 'aes-256-gcm'
  private masterKey: Buffer

  constructor(masterKeyEnv: string = 'MASTER_ENCRYPTION_KEY') {
    const keyHex = process.env[masterKeyEnv]

    if (!keyHex) {
      console.warn(`Master encryption key not found in ${masterKeyEnv}`)
      this.masterKey = crypto.randomBytes(32)
      return
    }

    this.masterKey = Buffer.from(keyHex, 'hex')

    if (this.masterKey.length !== 32) {
      console.warn('Master key must be 32 bytes (256 bits)')
    }
  }

  encrypt(text: string): string {
    const iv = crypto.randomBytes(12)
    const cipher = crypto.createCipheriv(this.algorithm, this.masterKey, iv)

    let encrypted = cipher.update(text, 'utf8', 'hex')
    encrypted += cipher.final('hex')

    const authTag = cipher.getAuthTag()

    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
  }

  decrypt(encryptedText: string): string {
    const [ivHex, authTagHex, encrypted] = encryptedText.split(':')

    const iv = Buffer.from(ivHex, 'hex')
    const authTag = Buffer.from(authTagHex, 'hex')

    const decipher = crypto.createDecipheriv(this.algorithm, this.masterKey, iv)
    decipher.setAuthTag(authTag)

    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')

    return decrypted
  }
}

/**
 * Secrets Validator
 */
export class SecretsValidator {
  static validateRequiredSecrets(requiredSecrets: string[]): string[] {
    const missing: string[] = []

    for (const secret of requiredSecrets) {
      if (!process.env[secret]) {
        missing.push(secret)
      }
    }

    return missing
  }

  static validateSecretStrength(secret: string, minLength: number = 16): boolean {
    if (secret.length < minLength) return false

    const hasUpperCase = /[A-Z]/.test(secret)
    const hasLowerCase = /[a-z]/.test(secret)
    const hasNumbers = /[0-9]/.test(secret)
    const hasSpecial = /[!@#$%^&*]/.test(secret)

    return hasUpperCase && hasLowerCase && hasNumbers && hasSpecial
  }

  static validateJWTSecret(secret: string): boolean {
    return secret.length >= 32
  }

  static validateDatabaseUrl(url: string): boolean {
    try {
      const validProtocols = ['postgresql://', 'mysql://', 'mongodb://']
      return validProtocols.some((protocol) => url.startsWith(protocol))
    } catch {
      return false
    }
  }
}

export default {
  SecretsManager,
  EnvSecretsManager,
  getSecretsManager,
  CryptoUtils,
  SecretsValidator,
}
