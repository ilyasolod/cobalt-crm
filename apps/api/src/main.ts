import 'reflect-metadata'
import { ForbiddenException, Logger, ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import { AppModule } from './app.module'
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter'
import {
  getAllowedOrigins,
  getTrustProxySetting,
  validateSecurityConfig,
} from './common/config/security.config'

async function bootstrap() {
  const logger = new Logger('Bootstrap')
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  })

  const config = app.get(ConfigService)
  validateSecurityConfig(config, logger)

  const port = Number(config.get<string>('API_PORT') || 4000)
  const allowedOrigins = getAllowedOrigins(config)

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      hsts: { maxAge: 31536000, includeSubDomains: true },
    }),
  )

  app.use(cookieParser())
  app.setGlobalPrefix('api')

  // Strict CORS allowlist
  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true)
      } else {
        callback(new ForbiddenException('Origin not allowed by CORS'))
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })

  // Strict DTO validation (blocks mass assignment / unknown fields)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )

  app.useGlobalFilters(new AllExceptionsFilter())

  const expressApp = app.getHttpAdapter().getInstance()
  // Disabled by default: Express must not trust client-supplied X-Forwarded-For when reachable
  // directly (otherwise rate limits and audit-log IPs can be spoofed). Set TRUST_PROXY=1 only
  // when the API is deployed behind a trusted reverse proxy.
  expressApp.set('trust proxy', getTrustProxySetting(config))
  expressApp.disable('x-powered-by')

  await app.listen(port)
  logger.log(`CRM API running on http://localhost:${port}/api`)
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Fatal startup error:', err instanceof Error ? err.message : err)
  process.exit(1)
})
