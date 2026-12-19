import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Throttle } from '@nestjs/throttler'
import type { Request, Response } from 'express'
import { AuthService } from './auth.service'
import { ChangePasswordDto, LoginDto } from './dto/login.dto'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { getAllowedOrigins } from '../common/config/security.config'
import type { AuthUser } from '../common/types/auth-user'
import { REFRESH_COOKIE } from './auth.constants'

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  private cookieOptions(expiresAt?: Date) {
    const isProd = this.config.get<string>('NODE_ENV') === 'production'
    return {
      httpOnly: true,
      secure: isProd,
      sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
      path: '/api/auth',
      ...(expiresAt ? { expires: expiresAt } : {}),
    }
  }

  /**
   * CSRF defence for cookie-authenticated endpoints: browsers always send Origin on cross-origin
   * POST/PATCH/DELETE, so reject requests coming from origins outside the allowlist. Requests
   * without an Origin header (curl, server-to-server, non-browser clients) still pass unless the
   * browser explicitly marks them as cross-site via Sec-Fetch-Site.
   */
  private assertTrustedOrigin(req: Request): void {
    const origin = req.headers.origin
    if (origin) {
      if (!getAllowedOrigins(this.config).includes(origin)) {
        throw new ForbiddenException('Источник запроса не разрешён')
      }
      return
    }
    const fetchSite = req.headers['sec-fetch-site']
    if (fetchSite === 'cross-site') {
      throw new ForbiddenException('Источник запроса не разрешён')
    }
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.assertTrustedOrigin(req)
    const result = await this.authService.login(
      dto.username,
      dto.password,
      req.ip,
      req.headers['user-agent'],
    )
    res.cookie(REFRESH_COOKIE, result.refreshToken, this.cookieOptions(result.refreshExpiresAt))
    return {
      ok: true,
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    }
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    this.assertTrustedOrigin(req)
    const raw = req.cookies?.[REFRESH_COOKIE] as string | undefined
    const result = await this.authService.refresh(raw, req.ip, req.headers['user-agent'])
    res.cookie(REFRESH_COOKIE, result.refreshToken, this.cookieOptions(result.refreshExpiresAt))
    return {
      ok: true,
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    this.assertTrustedOrigin(req)
    const raw = req.cookies?.[REFRESH_COOKIE] as string | undefined
    await this.authService.logout(raw)
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions())
    return { ok: true, data: null }
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return { ok: true, data: user }
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.changePassword(
      user.id,
      user.studioId,
      dto.currentPassword,
      dto.newPassword,
    )
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions())
    return { ok: true, data: { message: 'Пароль обновлён. Войдите заново.' } }
  }
}
