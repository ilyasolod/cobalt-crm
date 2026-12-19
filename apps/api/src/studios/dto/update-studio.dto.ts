import { IsEmail, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator'

export class UpdateStudioDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string

  @IsOptional()
  @IsString()
  @MaxLength(200)
  address?: string

  @IsOptional()
  @IsString()
  @MaxLength(30)
  whatsapp?: string

  @IsOptional()
  @IsEmail()
  ownerEmail?: string

  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  openTime?: string

  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  closeTime?: string

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  boxesCount?: number

  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(240)
  slotStepMin?: number

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  maxDaysAhead?: number

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(500_000_000)
  monthlyGoal?: number
}
