import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common'
import { UserRole } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import type { AuthUser } from '../common/types/auth-user'
import { CreateBlockDto } from './dto/block.dto'

@Controller('blocks')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BlocksController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const items = await this.prisma.scheduleBlock.findMany({
      where: { studioId: user.studioId },
      orderBy: { date: 'asc' },
    })
    return { ok: true, data: items }
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER)
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateBlockDto) {
    const created = await this.prisma.scheduleBlock.create({
      data: {
        studioId: user.studioId,
        date: dto.date,
        startTime: dto.startTime || '',
        endTime: dto.endTime || '',
        reason: dto.reason?.trim() || 'Занято',
      },
    })
    await this.prisma.auditLog.create({
      data: {
        studioId: user.studioId,
        userId: user.id,
        action: 'BLOCK_CREATED',
        entityType: 'SCHEDULE_BLOCK',
        entityId: created.id,
        meta: { date: created.date, startTime: created.startTime, endTime: created.endTime },
      },
    })
    return { ok: true, data: created }
  }

  @Delete(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER)
  async remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const existing = await this.prisma.scheduleBlock.findFirst({
      where: { id, studioId: user.studioId },
      select: { id: true, date: true },
    })
    if (!existing) throw new NotFoundException('Блокировка не найдена')
    await this.prisma.$transaction([
      this.prisma.scheduleBlock.delete({ where: { id: existing.id } }),
      this.prisma.auditLog.create({
        data: {
          studioId: user.studioId,
          userId: user.id,
          action: 'BLOCK_DELETED',
          entityType: 'SCHEDULE_BLOCK',
          entityId: existing.id,
          meta: { date: existing.date },
        },
      }),
    ])
    return { ok: true, data: null }
  }
}
