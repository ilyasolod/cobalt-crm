import { OrderStatus, PaymentStatus } from '@prisma/client'
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator'

export class CreateOrderDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Дата должна быть в формате YYYY-MM-DD' })
  date: string

  @Matches(/^\d{2}:\d{2}$/, { message: 'Время должно быть в формате HH:mm' })
  time: string

  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  endTime?: string

  @IsString()
  @MaxLength(120)
  clientName: string

  @IsString()
  @MaxLength(32)
  clientPhone: string

  @IsOptional()
  @IsString()
  @MaxLength(120)
  car?: string

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  services?: string[]

  @IsInt()
  @Min(0)
  @Max(50_000_000)
  totalPrice: number

  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus

  @IsOptional()
  @IsEnum(PaymentStatus)
  paymentStatus?: PaymentStatus

  @IsOptional()
  @IsString()
  @MaxLength(80)
  master?: string

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string
}

export class UpdateOrderDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string

  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  time?: string

  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  endTime?: string

  @IsOptional()
  @IsString()
  @MaxLength(120)
  clientName?: string

  @IsOptional()
  @IsString()
  @MaxLength(32)
  clientPhone?: string

  @IsOptional()
  @IsString()
  @MaxLength(120)
  car?: string

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  services?: string[]

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50_000_000)
  totalPrice?: number

  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus

  @IsOptional()
  @IsEnum(PaymentStatus)
  paymentStatus?: PaymentStatus

  @IsOptional()
  @IsString()
  @MaxLength(80)
  master?: string

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string
}
