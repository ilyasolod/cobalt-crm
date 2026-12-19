import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common'
import { UserRole } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import type { AuthUser } from '../common/types/auth-user'
import { UpdateStudioDto } from './dto/update-studio.dto'

@Controller('studios')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StudiosController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('me')
  async getMyStudio(@CurrentUser() user: AuthUser) {
    const studio = await this.prisma.studio.findUniqueOrThrow({
      where: { id: user.studioId },
      select: {
        id: true,
        slug: true,
        name: true,
        address: true,
        whatsapp: true,
        ownerEmail: true,
        openTime: true,
        closeTime: true,
        boxesCount: true,
        slotStepMin: true,
        maxDaysAhead: true,
        monthlyGoal: true,
      },
    })
    return { ok: true, data: studio }
  }

  @Patch('me')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  async updateMyStudio(@CurrentUser() user: AuthUser, @Body() dto: UpdateStudioDto) {
    const updated = await this.prisma.studio.update({
      where: { id: user.studioId },
      data: dto,
      select: {
        id: true,
        slug: true,
        name: true,
        address: true,
        whatsapp: true,
        ownerEmail: true,
        openTime: true,
        closeTime: true,
        boxesCount: true,
        slotStepMin: true,
        maxDaysAhead: true,
        monthlyGoal: true,
      },
    })
    await this.prisma.auditLog.create({
      data: {
        studioId: user.studioId,
        userId: user.id,
        action: 'STUDIO_UPDATED',
        entityType: 'STUDIO',
        entityId: user.studioId,
      },
    })
    return { ok: true, data: updated }
  }

  @Get('me/team')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER)
  async getTeam(@CurrentUser() user: AuthUser) {
    const members = await this.prisma.user.findMany({
      where: { studioId: user.studioId },
      select: {
        id: true,
        username: true,
        displayName: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
      },
      orderBy: { createdAt: 'asc' },
    })
    return { ok: true, data: members }
  }
}
