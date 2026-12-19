import { Controller, Get, UseGuards } from '@nestjs/common'
import { OrderStatus, PaymentStatus } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import type { AuthUser } from '../common/types/auth-user'

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('overview')
  async overview(@CurrentUser() user: AuthUser) {
    const [studio, orders] = await Promise.all([
      this.prisma.studio.findUniqueOrThrow({
        where: { id: user.studioId },
        select: { monthlyGoal: true },
      }),
      this.prisma.order.findMany({
        where: { studioId: user.studioId },
        select: { status: true, paymentStatus: true, totalPrice: true },
      }),
    ])

    const active = orders.filter((o) => o.status !== OrderStatus.CANCELLED)
    const completed = active.filter(
      (o) => o.status === OrderStatus.COMPLETED || o.status === OrderStatus.READY,
    )
    const pipeline = active.filter(
      (o) =>
        o.status === OrderStatus.NEW ||
        o.status === OrderStatus.CONFIRMED ||
        o.status === OrderStatus.IN_PROGRESS,
    )

    const sum = (arr: typeof orders) => arr.reduce((a, b) => a + b.totalPrice, 0)
    const totalVolume = sum(active)
    const paid = sum(active.filter((o) => o.paymentStatus === PaymentStatus.PAID))
    const prepaid = sum(active.filter((o) => o.paymentStatus === PaymentStatus.PREPAID))
    const unpaid = sum(active.filter((o) => o.paymentStatus === PaymentStatus.UNPAID))

    return {
      ok: true,
      data: {
        monthlyGoal: studio.monthlyGoal,
        totalOrders: active.length,
        totalVolume,
        completedSum: sum(completed),
        pipelineSum: sum(pipeline),
        winRate: active.length ? Math.round((completed.length / active.length) * 100) : 0,
        goalPct: studio.monthlyGoal
          ? Math.min(100, Math.round((totalVolume / studio.monthlyGoal) * 100))
          : 0,
        finance: { paid, prepaid, unpaid },
      },
    }
  }
}
