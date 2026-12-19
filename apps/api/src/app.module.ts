import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { APP_GUARD } from '@nestjs/core'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { PrismaModule } from './prisma/prisma.module'
import { AuthModule } from './auth/auth.module'
import { HealthController } from './health/health.controller'
import { StudiosController } from './studios/studios.controller'
import { OrdersController } from './orders/orders.controller'
import { ServicesController } from './services/services.controller'
import { BlocksController } from './blocks/blocks.controller'
import { AnalyticsController } from './analytics/analytics.controller'
import { AuditController } from './audit/audit.controller'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: Number(config.get<string>('THROTTLE_TTL_MS') || 60000),
          limit: Number(config.get<string>('THROTTLE_LIMIT') || 120),
        },
      ],
    }),
    PrismaModule,
    AuthModule,
  ],
  controllers: [
    HealthController,
    StudiosController,
    OrdersController,
    ServicesController,
    BlocksController,
    AnalyticsController,
    AuditController,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
