import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import { randomBytes } from 'node:crypto'
import { OrderStatus, PaymentStatus, UserRole } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import type { AuthUser } from '../common/types/auth-user'
import { CreateOrderDto, UpdateOrderDto } from './dto/order.dto'

const ALLOWED_MASTER_TARGET_STATUSES = new Set<OrderStatus>([
  OrderStatus.CONFIRMED,
  OrderStatus.IN_PROGRESS,
  OrderStatus.READY,
])

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: OrderStatus,
    @Query('paymentStatus') paymentStatus?: PaymentStatus,
    @Query('search') search?: string,
  ) {
    const validStatus = status && Object.values(OrderStatus).includes(status) ? status : undefined
    const validPayment =
      paymentStatus && Object.values(PaymentStatus).includes(paymentStatus)
        ? paymentStatus
        : undefined
    const q = search?.trim().slice(0, 80)

    const orders = await this.prisma.order.findMany({
      where: {
        studioId: user.studioId,
        ...(validStatus ? { status: validStatus } : {}),
        ...(validPayment ? { paymentStatus: validPayment } : {}),
        ...(q
          ? {
              OR: [
                { orderCode: { contains: q, mode: 'insensitive' } },
                { clientName: { contains: q, mode: 'insensitive' } },
                { clientPhone: { contains: q, mode: 'insensitive' } },
                { car: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ date: 'desc' }, { time: 'desc' }],
      take: 300,
    })

    return { ok: true, data: orders }
  }

  @Get(':id')
  async getOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, studioId: user.studioId },
    })
    if (!order) throw new NotFoundException('Заказ не найден')
    return { ok: true, data: order }
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER)
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    const order = await this.prisma.$transaction(async (tx) => {
      const count = await tx.order.count({ where: { studioId: user.studioId } })
      const suffix = randomBytes(1).toString('hex').toUpperCase()
      const orderCode = `DT-${1050 + count}-${suffix}`
      const created = await tx.order.create({
        data: {
          studioId: user.studioId,
          orderCode,
          date: dto.date,
          time: dto.time,
          endTime: dto.endTime || dto.time,
          clientName: dto.clientName.trim(),
          clientPhone: dto.clientPhone.trim(),
          car: dto.car?.trim() || '',
          services: dto.services || [],
          totalPrice: dto.totalPrice,
          status: dto.status || OrderStatus.NEW,
          paymentStatus: dto.paymentStatus || PaymentStatus.UNPAID,
          master: dto.master?.trim() || '',
          comment: dto.comment?.trim() || '',
          note: dto.note?.trim() || '',
        },
      })
      await tx.auditLog.create({
        data: {
          studioId: user.studioId,
          userId: user.id,
          action: 'ORDER_CREATED',
          entityType: 'ORDER',
          entityId: created.id,
          meta: { orderCode: created.orderCode },
        },
      })
      return created
    })
    return { ok: true, data: order }
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateOrderDto,
  ) {
    // Field-level authorization: MASTER may only move the order status (within active workflow)
    // and leave a note. Closing/cancelling orders, price, payment status, schedule, client data
    // and master assignment are manager+ fields.
    if (user.role === UserRole.MASTER) {
      const allowedForMaster = new Set(['status', 'note'])
      const forbidden = Object.entries(dto)
        .filter(([key, value]) => value !== undefined && !allowedForMaster.has(key))
        .map(([key]) => key)
      if (forbidden.length > 0) {
        throw new ForbiddenException(
          `Роль MASTER может изменять только статус и примечание заказа (запрещено: ${forbidden.join(', ')})`,
        )
      }
      if (dto.status !== undefined && !ALLOWED_MASTER_TARGET_STATUSES.has(dto.status)) {
        throw new ForbiddenException(
          `Роль MASTER не может устанавливать статус ${dto.status} (доступны: CONFIRMED, IN_PROGRESS, READY)`,
        )
      }
    }

    const existing = await this.prisma.order.findFirst({
      where: { id, studioId: user.studioId },
      select: { id: true, status: true },
    })
    if (!existing) throw new NotFoundException('Заказ не найден')

    if (
      user.role === UserRole.MASTER &&
      dto.status !== undefined &&
      dto.status !== existing.status &&
      (existing.status === OrderStatus.COMPLETED || existing.status === OrderStatus.CANCELLED)
    ) {
      throw new ForbiddenException(
        'Роль MASTER не может повторно открывать завершённый или отменённый заказ',
      )
    }

    const updated = await this.prisma.order.update({
      where: { id: existing.id },
      data: dto,
    })

    await this.prisma.auditLog.create({
      data: {
        studioId: user.studioId,
        userId: user.id,
        action: 'ORDER_UPDATED',
        entityType: 'ORDER',
        entityId: updated.id,
        meta: { status: updated.status, paymentStatus: updated.paymentStatus },
      },
    })
    return { ok: true, data: updated }
  }

  @Delete(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER)
  async remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const existing = await this.prisma.order.findFirst({
      where: { id, studioId: user.studioId },
      select: { id: true, orderCode: true },
    })
    if (!existing) throw new NotFoundException('Заказ не найден')

    await this.prisma.$transaction([
      this.prisma.order.delete({ where: { id: existing.id } }),
      this.prisma.auditLog.create({
        data: {
          studioId: user.studioId,
          userId: user.id,
          action: 'ORDER_DELETED',
          entityType: 'ORDER',
          entityId: existing.id,
          meta: { orderCode: existing.orderCode },
        },
      }),
    ])
    return { ok: true, data: null }
  }
}
