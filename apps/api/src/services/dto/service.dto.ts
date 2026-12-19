import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'

export class UpsertServiceDto {
  @IsString()
  @MaxLength(140)
  name: string

  @IsInt()
  @Min(0)
  @Max(50_000_000)
  price: number

  @IsInt()
  @Min(15)
  @Max(2880)
  durationMin: number

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string

  @IsOptional()
  @IsBoolean()
  active?: boolean
}
