import { UserRole } from '@prisma/client'

export interface AuthUser {
  id: string
  studioId: string
  username: string
  displayName: string
  role: UserRole
}
