export const MIN_PASSWORD_LENGTH = 12
export const MAX_PASSWORD_LENGTH = 128

// Small offline list of the most abused passwords/passphrases (lowercased).
const COMMON_PASSWORDS = new Set([
  '123456789012',
  '1234567890123',
  '12345678901234',
  '1234567890',
  '12345678910',
  '123123123123',
  '111111111111',
  '000000000000',
  'qwertyuiop12',
  'qwerty123456',
  'qwertyuiop123',
  'password1234',
  'password12345',
  'password123456',
  'passw0rd1234',
  'admin1234567',
  'admin12345678',
  'administrator',
  'administrator1',
  'welcome12345',
  'welcome123456',
  'letmein12345',
  'iloveyou1234',
  'changeme1234',
  'changeme12345',
  'cobalt123456',
  'cobaltcrm123',
  'parol1234567',
  'пароль123456',
  'йцукенгшщзф',
])

export interface PasswordContext {
  username?: string
  email?: string
  displayName?: string
}

/**
 * Returns a human-readable reason when the password is too weak, or null when it is acceptable.
 */
export function validatePasswordStrength(
  password: string,
  context: PasswordContext = {},
): string | null {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return `Пароль должен содержать минимум ${MIN_PASSWORD_LENGTH} символов`
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Пароль должен быть не длиннее ${MAX_PASSWORD_LENGTH} символов`
  }

  const lower = password.toLowerCase()
  if (/change[_-]?me|replace[_-]?me|your[_-]?password|placeholder/i.test(lower)) {
    return 'Пароль содержит placeholder-значение — задайте реальный пароль'
  }
  if (COMMON_PASSWORDS.has(lower) || /password|qwerty|123456|пароль/i.test(lower)) {
    return 'Пароль слишком распространённый — выберите другой'
  }
  if (/^\d+$/.test(password)) {
    return 'Пароль не должен состоять только из цифр'
  }
  if (/^(.)\1+$/s.test(password)) {
    return 'Пароль слишком простой'
  }
  // Blocks runs like "abcdefghijkl", "1234567890ab", "qwertyuiop12"
  if (isSequentialRun(lower)) {
    return 'Пароль слишком простой (последовательность символов)'
  }
  if (context.username && context.username.trim().length >= 3) {
    if (lower.includes(context.username.trim().toLowerCase())) {
      return 'Пароль не должен содержать логин'
    }
  }
  if (context.email) {
    const localPart = context.email.split('@')[0]?.toLowerCase()
    if (localPart && localPart.length >= 4 && lower.includes(localPart)) {
      return 'Пароль не должен содержать e-mail'
    }
  }
  return null
}

function isSequentialRun(value: string): boolean {
  const sequences = ['abcdefghijklmnopqrstuvwxyz', '01234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm']
  for (const base of sequences) {
    for (let start = 0; start + 6 <= base.length; start++) {
      const slice = base.slice(start, start + 6)
      if (value === slice || value === [...slice].reverse().join('')) return true
    }
  }
  return false
}
