import { Logger } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'

const WEAK_SECRET_PATTERN = /please_set|change_me|replace_me|your[_-]?secret|example/i
const WEAK_DB_PATTERNS = [/crm_dev_password_change_me/i, /change_me_strong_db_password/i]
const MIN_SECRET_LENGTH = 32

export function getAllowedOrigins(config: ConfigService): string[] {
  return (config.get<string>('CORS_ORIGIN') || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
}

/**
 * TRUST_PROXY controls how Express resolves req.ip (used by the rate limiter and audit log).
 * Must stay disabled when the API is reachable directly, otherwise clients can spoof X-Forwarded-For.
 * Set TRUST_PROXY=1 (or the number of proxy hops) only when the API sits behind a trusted reverse proxy.
 */
export function getTrustProxySetting(config: ConfigService): boolean | number | string {
  const raw = String(config.get<string>('TRUST_PROXY') ?? '').trim().toLowerCase()
  if (!raw || raw === 'false' || raw === '0' || raw === 'no' || raw === 'off') return false
  if (raw === 'true' || raw === 'yes' || raw === 'on') return true
  if (/^\d+$/.test(raw)) return Number(raw)
  return raw
}

/**
 * Fail fast on missing/placeholder secrets and unsafe production settings.
 */
export function validateSecurityConfig(config: ConfigService, logger: Logger): void {
  const isProd = config.get<string>('NODE_ENV') === 'production'
  const accessSecret = config.get<string>('JWT_ACCESS_SECRET') ?? ''
  const refreshSecret = config.get<string>('JWT_REFRESH_SECRET') ?? ''
  const databaseUrl = config.get<string>('DATABASE_URL') ?? ''
  const problems: string[] = []

  if (accessSecret.length < MIN_SECRET_LENGTH) {
    problems.push(`JWT_ACCESS_SECRET должен быть не короче ${MIN_SECRET_LENGTH} символов`)
  }
  if (refreshSecret.length < MIN_SECRET_LENGTH) {
    problems.push(`JWT_REFRESH_SECRET должен быть не короче ${MIN_SECRET_LENGTH} символов`)
  }
  if (accessSecret && refreshSecret && accessSecret === refreshSecret) {
    problems.push('JWT_ACCESS_SECRET и JWT_REFRESH_SECRET должны различаться')
  }
  if (!databaseUrl) {
    problems.push('DATABASE_URL не задан')
  }

  if (isProd) {
    if (WEAK_SECRET_PATTERN.test(accessSecret)) {
      problems.push('JWT_ACCESS_SECRET содержит placeholder-значение из .env.example')
    }
    if (WEAK_SECRET_PATTERN.test(refreshSecret)) {
      problems.push('JWT_REFRESH_SECRET содержит placeholder-значение из .env.example')
    }
    if (WEAK_DB_PATTERNS.some((re) => re.test(databaseUrl))) {
      problems.push('DATABASE_URL использует дефолтный пароль из .env.example / docker-compose')
    }
    const origins = getAllowedOrigins(config)
    if (origins.length === 0) {
      problems.push('CORS_ORIGIN не задан для production')
    }
    for (const origin of origins) {
      if (/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(origin)) {
        problems.push(`CORS_ORIGIN не должен содержать localhost в production: ${origin}`)
      } else if (!/^https:\/\//i.test(origin)) {
        problems.push(`CORS_ORIGIN должен использовать https в production: ${origin}`)
      }
    }
  }

  if (problems.length > 0) {
    logger.error('Проверка конфигурации безопасности не пройдена:')
    for (const problem of problems) logger.error(` - ${problem}`)
    throw new Error(`Insecure configuration: ${problems.join('; ')}`)
  }

  if (!isProd && WEAK_SECRET_PATTERN.test(accessSecret)) {
    logger.warn('JWT-секреты выглядят как placeholder-значения — замените их перед деплоем в production')
  }
}
