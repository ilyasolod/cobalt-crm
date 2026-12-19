import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import type { Request } from 'express'
import { PrismaService } from '../../prisma/prisma.service'
import type { AuthUser } from '../types/auth-user'
import { JWT_ALGORITHM, JWT_AUDIENCE, JWT_ISSUER } from '../../auth/auth.constants'

interface JwtPayload {
  sub: string
  studioId: string
  role: AuthUser['role']
  username: string
  ver?: number
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>()
    const authHeader = request.headers.authorization || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''

    if (!token) {
      throw new UnauthorizedException('Требуется авторизация')
    }

    let payload: JwtPayload
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        algorithms: [JWT_ALGORITHM],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      })
    } catch {
      throw new UnauthorizedException('Сессия истекла или токен недействителен')
    }

    if (typeof payload?.sub !== 'string' || !payload.sub) {
      throw new UnauthorizedException('Сессия истекла или токен недействителен')
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        studioId: true,
        username: true,
        displayName: true,
        role: true,
        isActive: true,
        tokenVersion: true,
        studio: { select: { isActive: true } },
      },
    })

    if (!user || !user.isActive || !user.studio.isActive) {
      throw new UnauthorizedException('Аккаунт или студия деактивированы')
    }

    // Access tokens revoked by password change / logout / refresh-token reuse carry an outdated ver.
    if ((payload.ver ?? -1) !== user.tokenVersion) {
      throw new UnauthorizedException('Сессия недействительна, выполните вход заново')
    }

    request.user = {
      id: user.id,
      studioId: user.studioId,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
    }
    return true
  }
}
