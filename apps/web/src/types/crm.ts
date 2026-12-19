export type OrderStatus =
  | 'Новая'
  | 'Подтверждена'
  | 'В работе'
  | 'Готова'
  | 'Выдана'
  | 'Отменена'

export type PaymentStatus = 'Не оплачено' | 'Предоплата' | 'Оплачено'

export type NavTab =
  | 'overview'
  | 'orders'
  | 'clients'
  | 'calendar'
  | 'finance'
  | 'services'
  | 'settings'

export interface CrmOrder {
  id: string
  orderCode: string
  createdAt: string
  date: string // YYYY-MM-DD
  time: string // HH:mm
  endTime: string // HH:mm
  clientName: string
  clientPhone: string
  car: string
  services: string[]
  totalPrice: number
  status: OrderStatus
  comment: string
  note: string
  master: string
  paymentStatus: PaymentStatus
}

export interface CrmService {
  id: string
  name: string
  price: number
  durationMin: number
  description: string
  active: boolean
}

export interface CrmBlock {
  id: string
  date: string // YYYY-MM-DD
  startTime: string
  endTime: string
  reason: string
}

export interface CrmSettings {
  studioName: string
  address: string
  whatsapp: string
  ownerEmail: string
  openTime: string
  closeTime: string
  boxesCount: number
  slotStepMin: number
  maxDaysAhead: number
  monthlyGoal: number
}

export interface CrmBootstrapData {
  settings: CrmSettings
  services: CrmService[]
  bookings: CrmOrder[]
  blocks: CrmBlock[]
  syncedAt: string
}

export interface CrmClientSummary {
  phone: string
  name: string
  cars: string[]
  ordersCount: number
  totalSpent: number
  lastVisitDate: string
  orders: CrmOrder[]
}

export interface AuthSession {
  mode: 'api' | 'demo'
  username: string
  displayName: string
  role: 'OWNER' | 'ADMIN' | 'MANAGER' | 'MASTER'
  studioName: string
}

export interface ActivityEvent {
  id: string
  time: string
  title: string
  detail: string
  tone: 'blue' | 'cyan' | 'emerald' | 'amber' | 'rose'
}
