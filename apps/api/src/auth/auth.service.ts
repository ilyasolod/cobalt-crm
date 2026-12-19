import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcrypt'
import { createHash, randomBytes } from 'node:crypto'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import type { AuthUser } from '../common/types/auth-user'
import { validatePasswordStrength } from '../common/validators/password-policy'
import {
  INVALID_CREDENTIALS_MESSAGE,
  IP_FAILURE_WINDOW_MS,
  JWT_ALGORITHM,
  JWT_AUDIENCE,
  JWT_ISSUER,
  LOCK_DURATION_MS,
  MAX_FAILED_ATTEMPTS,
  MAX_IP_ATTEMPTS,
  MAX_TRACKED_IP_KEYS,
  SESSION_EXPIRED_MESSAGE,
} from './auth.constants'

// Precomputed dummy bcrypt hash to avoid user-enumeration timing leaks
const DUMMY_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO2C2e7q6J3Y8v1x0dW1Z3bQ3b3p2yOWe'

interface IpFailureEntry {
  count: number
  resetAt: number
}

@Injectable()
export class AuthService {
  // Per-IP + username throttling: an attacker cannot lock the account for the legitimate owner
  // (old global account lockout allowed permanent DoS on "Admin" with 5 bad requests / 15 min).
  private readonly ipFailures = new Map<string, IpFailureEntry>()

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  private hashToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex')
  }

  private signAccessToken(user: AuthUser, tokenVersion: number): Promise<string> {
    return this.jwtService.signAsync(
      {
        sub: user.id,
        studioId: user.studioId,
        role: user.role,
        username: user.username,
        ver: tokenVersion,
      },
      {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: (this.config.get<string>('JWT_ACCESS_TTL') || '15m') as any,
        algorithm: JWT_ALGORITHM,
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      },
    )
  }

  private async issueRefreshToken(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    const raw = randomBytes(48).toString('base64url')
    const tokenHash = this.hashToken(raw)
    const ttlDays = Number(this.config.get<string>('JWT_REFRESH_TTL_DAYS') || 7)
    const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000)

    await client.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
        ipAddress: ipAddress?.slice(0, 64),
        userAgent: userAgent?.slice(0, 255),
      },
    })

    return { raw, expiresAt }
  }

  private ipKey(ipAddress: string | undefined, username: string): string {
    return `${ipAddress || 'unknown'}|${username.trim().toLowerCase()}`
  }

  private isIpBlocked(key: string): boolean {
    const entry = this.ipFailures.get(key)
    if (!entry) return false
    if (entry.resetAt <= Date.now()) {
      this.ipFailures.delete(key)
      return false
    }
    return entry.count >= MAX_IP_ATTEMPTS
  }

  private registerIpFailure(key: string): void {
    const now = Date.now()
    const entry = this.ipFailures.get(key)
    if (!entry || entry.resetAt <= now) {
      if (this.ipFailures.size >= MAX_TRACKED_IP_KEYS) this.pruneIpFailures(now)
      this.ipFailures.set(key, { count: 1, resetAt: now + IP_FAILURE_WINDOW_MS })
    } else {
      entry.count += 1
    }
  }

  private clearIpFailures(key: string): void {
    this.ipFailures.delete(key)
  }

  private pruneIpFailures(now: number): void {
    for (const [key, entry] of this.ipFailures) {
      if (entry.resetAt <= now) this.ipFailures.delete(key)
    }
    // Still full of active entries: drop the oldest ones (Map preserves insertion order)
    if (this.ipFailures.size >= MAX_TRACKED_IP_KEYS) {
      const overflow = this.ipFailures.size - MAX_TRACKED_IP_KEYS + 1
      let removed = 0
      for (const key of this.ipFailures.keys()) {
        this.ipFailures.delete(key)
        if (++removed >= overflow) break
      }
    }
  }

  private async recordFailedAttempt(
    user: { id: string; studioId: string; failedLoginAttempts: number; lockedUntil: Date | null },
    ipAddress?: string,
  ): Promise<void> {
    const now = new Date()
    const alreadyLocked = Boolean(user.lockedUntil && user.lockedUntil > now)
    let attempts = user.failedLoginAttempts + 1
    let lockedUntil = alreadyLocked ? user.lockedUntil : null
    if (!alreadyLocked && attempts >= MAX_FAILED_ATTEMPTS) {
      lockedUntil = new Date(now.getTime() + LOCK_DURATION_MS)
      attempts = 0
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: attempts, lockedUntil },
    })

    await this.prisma.auditLog.create({
      data: {
        studioId: user.studioId,
        userId: user.id,
        action: lockedUntil ? 'AUTH_LOCKED' : 'AUTH_FAILED',
        entityType: 'USER',
        entityId: user.id,
        ipAddress: ipAddress?.slice(0, 64),
      },
    })
  }

  async login(
    username: string,
    password: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const trimmedUsername = username.trim()
    const ipKey = this.ipKey(ipAddress, trimmedUsername)

    // This IP already exhausted its attempts for this username: run a dummy hash to keep timing
    // uniform and answer with the same generic error.
    if (this.isIpBlocked(ipKey)) {
      await bcrypt.compare(password, DUMMY_HASH)
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE)
    }

    const user = await this.prisma.user.findUnique({
      where: { username: trimmedUsername },
      include: { studio: { select: { id: true, name: true, slug: true, isActive: true } } },
    })

    if (!user) {
      await bcrypt.compare(password, DUMMY_HASH)
      this.registerIpFailure(ipKey)
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE)
    }

    // Always verify the password, even while the account is flagged as locked. The DB lock flag is
    // kept for auditing/alerting only: a correct password from the legitimate owner must never be
    // rejected because an attacker triggered failed attempts (lockout-DoS prevention).
    const valid = await bcrypt.compare(password, user.passwordHash)

    if (!valid || !user.isActive || !user.studio.isActive) {
      this.registerIpFailure(ipKey)
      await this.recordFailedAttempt(user, ipAddress)
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE)
    }

    this.clearIpFailures(ipKey)

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
    })

    const authUser: AuthUser = {
      id: user.id,
      studioId: user.studioId,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
    }

    const accessToken = await this.signAccessToken(authUser, user.tokenVersion)
    const refresh = await this.issueRefreshToken(user.id, ipAddress, userAgent)

    await this.prisma.auditLog.create({
      data: {
        studioId: user.studioId,
        userId: user.id,
        action: 'AUTH_LOGIN',
        entityType: 'USER',
        entityId: user.id,
        ipAddress: ipAddress?.slice(0, 64),
      },
    })

    return {
      accessToken,
      refreshToken: refresh.raw,
      refreshExpiresAt: refresh.expiresAt,
      user: {
        ...authUser,
        studioName: user.studio.name,
        studioSlug: user.studio.slug,
      },
    }
  }

  /**
   * A refresh token that was already rotated/revoked is being replayed: treat it as theft,
   * revoke every active refresh token and invalidate all outstanding access tokens.
   */
  private async handleRefreshReuse(userId: string, studioId: string, ipAddress?: string): Promise<void> {
    const now = new Date()
    await this.prisma.$transaction([
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { tokenVersion: { increment: 1 } },
      }),
      this.prisma.auditLog.create({
        data: {
          studioId,
          userId,
          action: 'AUTH_REFRESH_REUSE',
          entityType: 'USER',
          entityId: userId,
          ipAddress: ipAddress?.slice(0, 64),
        },
      }),
    ])
  }

  async refresh(rawToken: string | undefined, ipAddress?: string, userAgent?: string) {
    if (!rawToken) {
      throw new UnauthorizedException('Refresh-токен отсутствует')
    }

    const tokenHash = this.hashToken(rawToken)
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: { studio: { select: { id: true, name: true, slug: true, isActive: true } } },
        },
      },
    })

    if (!stored) {
      throw new UnauthorizedException(SESSION_EXPIRED_MESSAGE)
    }

    if (stored.revokedAt) {
      await this.handleRefreshReuse(stored.userId, stored.user.studioId, ipAddress)
      throw new UnauthorizedException(SESSION_EXPIRED_MESSAGE)
    }

    if (stored.expiresAt < new Date()) {
      throw new UnauthorizedException(SESSION_EXPIRED_MESSAGE)
    }

    if (!stored.user.isActive || !stored.user.studio.isActive) {
      throw new UnauthorizedException('Аккаунт деактивирован')
    }

    // Atomic rotation: only the request that flips revokedAt from NULL to a timestamp wins.
    // Concurrent reuse of the same token loses the claim and triggers reuse detection.
    const rotated = await this.prisma.$transaction(async (tx) => {
      const claim = await tx.refreshToken.updateMany({
        where: { id: stored.id, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { revokedAt: new Date() },
      })
      if (claim.count !== 1) return null
      return this.issueRefreshToken(stored.user.id, ipAddress, userAgent, tx)
    })

    if (!rotated) {
      await this.handleRefreshReuse(stored.userId, stored.user.studioId, ipAddress)
      throw new UnauthorizedException(SESSION_EXPIRED_MESSAGE)
    }

    const authUser: AuthUser = {
      id: stored.user.id,
      studioId: stored.user.studioId,
      username: stored.user.username,
      displayName: stored.user.displayName,
      role: stored.user.role,
    }

    const accessToken = await this.signAccessToken(authUser, stored.user.tokenVersion)

    return {
      accessToken,
      refreshToken: rotated.raw,
      refreshExpiresAt: rotated.expiresAt,
      user: {
        ...authUser,
        studioName: stored.user.studio.name,
        studioSlug: stored.user.studio.slug,
      },
    }
  }

  async logout(rawToken?: string) {
    if (!rawToken) return
    const tokenHash = this.hashToken(rawToken)
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, studioId: true } } },
    })
    if (!stored || stored.revokedAt) return
    if (stored.expiresAt < new Date()) return

    // Revoke the refresh token and bump tokenVersion so the corresponding access JWT dies too.
    // Other devices stay signed in: they silently refresh and receive the new tokenVersion.
    await this.prisma.$transaction([
      this.prisma.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: stored.user.id },
        data: { tokenVersion: { increment: 1 } },
      }),
      this.prisma.auditLog.create({
        data: {
          studioId: stored.user.studioId,
          userId: stored.user.id,
          action: 'AUTH_LOGOUT',
          entityType: 'USER',
          entityId: stored.user.id,
        },
      }),
    ])
  }

  async changePassword(userId: string, studioId: string, currentPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw new UnauthorizedException('Пользователь не найден')

    const valid = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!valid) throw new BadRequestException('Текущий пароль указан неверно')

    if (currentPassword === newPassword) {
      throw new BadRequestException('Новый пароль должен отличаться от текущего')
    }

    const weakReason = validatePasswordStrength(newPassword, {
      username: user.username,
      email: user.email ?? undefined,
      displayName: user.displayName,
    })
    if (weakReason) throw new BadRequestException(weakReason)

    const passwordHash = await bcrypt.hash(newPassword, 12)
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash, tokenVersion: { increment: 1 }, failedLoginAttempts: 0, lockedUntil: null },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.auditLog.create({
        data: {
          studioId,
          userId,
          action: 'AUTH_PASSWORD_CHANGED',
          entityType: 'USER',
          entityId: userId,
        },
      }),
    ])
    return { ok: true }
  }
}
