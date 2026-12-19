export const JWT_ISSUER = 'cobalt-crm'
export const JWT_AUDIENCE = 'cobalt-crm-api'
export const JWT_ALGORITHM = 'HS256' as const

export const REFRESH_COOKIE = 'crm_refresh'

export const MAX_FAILED_ATTEMPTS = 5
export const LOCK_DURATION_MS = 15 * 60 * 1000 // 15 minutes
export const IP_FAILURE_WINDOW_MS = 15 * 60 * 1000
export const MAX_IP_ATTEMPTS = 5
export const MAX_TRACKED_IP_KEYS = 10_000

export const INVALID_CREDENTIALS_MESSAGE = 'Неверный логин или пароль'
export const SESSION_EXPIRED_MESSAGE = 'Сессия истекла, выполните вход заново'
