import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import type { Request, Response } from 'express'

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name)

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest<Request>()

    let status = HttpStatus.INTERNAL_SERVER_ERROR
    let message: string | string[] = 'Внутренняя ошибка сервера'

    if (exception instanceof HttpException) {
      status = exception.getStatus()
      const res = exception.getResponse()
      if (typeof res === 'string') {
        message = res
      } else if (typeof res === 'object' && res !== null && 'message' in res) {
        message = (res as { message: string | string[] }).message
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT
        message = 'Запись с такими данными уже существует'
      } else if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND
        message = 'Запись не найдена'
      } else {
        status = HttpStatus.BAD_REQUEST
        message = 'Ошибка обработки данных'
      }
      this.logger.warn(`Prisma error ${exception.code} on ${request.method} ${request.url}`)
    } else {
      const err = exception as Error
      this.logger.error(
        `Unhandled exception on ${request.method} ${request.url}: ${err?.message || 'unknown'}`,
        err?.stack,
      )
    }

    response.status(status).json({
      ok: false,
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
    })
  }
}
