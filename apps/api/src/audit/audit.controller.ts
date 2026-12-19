import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { UserRole } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import type { AuthUser } from '../common/types/auth-user'

@Controller('audit')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  async list(
    @CurrentUser() user: AuthUser,
    @Query('action') action?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = Number(limit)
    const take = Number.isFinite(parsedLimit)
      ? Math.min(Math.max(Math.trunc(parsedLimit), 1), 200)
      : 100
    const actionFilter = action?.trim().slice(0, 60)

    const logs = await this.prisma.auditLog.findMany({
      where: {
        studioId: user.studioId,
        ...(actionFilter ? { action: actionFilter } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take,
      select: {
        id: true,
        userId: true,
        action: true,
        entityType: true,
        entityId: true,
        ipAddress: true,
        meta: true,
        createdAt: true,
      },
    })
    return { ok: true, data: logs }
  }
}
