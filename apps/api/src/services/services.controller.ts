import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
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
import { UpsertServiceDto } from './dto/service.dto'

@Controller('services')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ServicesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const items = await this.prisma.service.findMany({
      where: { studioId: user.studioId },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    })
    return { ok: true, data: items }
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  async create(@CurrentUser() user: AuthUser, @Body() dto: UpsertServiceDto) {
    const created = await this.prisma.service.create({
      data: {
        studioId: user.studioId,
        name: dto.name.trim(),
        price: dto.price,
        durationMin: dto.durationMin,
        description: dto.description?.trim() || '',
        active: dto.active ?? true,
      },
    })
    await this.prisma.auditLog.create({
      data: {
        studioId: user.studioId,
        userId: user.id,
        action: 'SERVICE_CREATED',
        entityType: 'SERVICE',
        entityId: created.id,
        meta: { name: created.name, price: created.price },
      },
    })
    return { ok: true, data: created }
  }

  @Patch(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpsertServiceDto,
  ) {
    const existing = await this.prisma.service.findFirst({
      where: { id, studioId: user.studioId },
      select: { id: true },
    })
    if (!existing) throw new NotFoundException('Услуга не найдена')

    const updated = await this.prisma.service.update({
      where: { id: existing.id },
      data: {
        name: dto.name.trim(),
        price: dto.price,
        durationMin: dto.durationMin,
        description: dto.description?.trim() || '',
        active: dto.active ?? true,
      },
    })
    await this.prisma.auditLog.create({
      data: {
        studioId: user.studioId,
        userId: user.id,
        action: 'SERVICE_UPDATED',
        entityType: 'SERVICE',
        entityId: updated.id,
        meta: { name: updated.name, price: updated.price, active: updated.active },
      },
    })
    return { ok: true, data: updated }
  }

  @Delete(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  async remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const existing = await this.prisma.service.findFirst({
      where: { id, studioId: user.studioId },
      select: { id: true, name: true },
    })
    if (!existing) throw new NotFoundException('Услуга не найдена')
    await this.prisma.$transaction([
      this.prisma.service.delete({ where: { id: existing.id } }),
      this.prisma.auditLog.create({
        data: {
          studioId: user.studioId,
          userId: user.id,
          action: 'SERVICE_DELETED',
          entityType: 'SERVICE',
          entityId: existing.id,
          meta: { name: existing.name },
        },
      }),
    ])
    return { ok: true, data: null }
  }
}
