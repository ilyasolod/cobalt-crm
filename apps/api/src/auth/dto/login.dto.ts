import { IsString, MaxLength, MinLength } from 'class-validator'
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '../../common/validators/password-policy'

export class LoginDto {
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  username: string

  @IsString()
  @MinLength(6)
  @MaxLength(MAX_PASSWORD_LENGTH)
  password: string
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(6)
  @MaxLength(MAX_PASSWORD_LENGTH)
  currentPassword: string

  @IsString()
  @MinLength(MIN_PASSWORD_LENGTH, {
    message: `Новый пароль должен содержать минимум ${MIN_PASSWORD_LENGTH} символов`,
  })
  @MaxLength(MAX_PASSWORD_LENGTH)
  newPassword: string
}
