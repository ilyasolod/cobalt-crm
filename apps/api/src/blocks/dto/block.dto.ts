import { IsOptional, IsString, Matches, MaxLength } from 'class-validator'

export class CreateBlockDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Дата должна быть в формате YYYY-MM-DD' })
  date: string

  @IsOptional()
  @Matches(/^(\d{2}:\d{2})?$/)
  startTime?: string

  @IsOptional()
  @Matches(/^(\d{2}:\d{2})?$/)
  endTime?: string

  @IsOptional()
  @IsString()
  @MaxLength(200)
  reason?: string
}
