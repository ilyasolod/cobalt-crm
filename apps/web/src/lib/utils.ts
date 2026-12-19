import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { CrmClientSummary, CrmOrder, OrderStatus, PaymentStatus } from '@/types/crm'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatMoney(amount: number): string {
  const n = Math.round(Number(amount) || 0)
  return `${n.toLocaleString('ru-RU')} ₸`
}

export function formatMoneyCompact(amount: number): string {
  const n = Math.round(Number(amount) || 0)
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.0', '')}M ₸`
  if (n >= 1_000) return `${Math.round(n / 1_000)}K ₸`
  return `${n} ₸`
}

export function formatPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`
  }
  return raw || '—'
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate) return '—'
  const [y, m, d] = isoDate.split('-')
  if (!y || !m || !d) return isoDate
  const months = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
  const mi = Math.max(0, Math.min(11, parseInt(m, 10) - 1))
  return `${parseInt(d, 10)} ${months[mi]}`
}

export function getTodayIso(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function getInitials(name: string): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return (parts[0] || 'АД').slice(0, 2).toUpperCase()
}

const AVATAR_PALETTES = [
  { bg: '#dbeafe', text: '#1e3a8a' }, // Royal Blue
  { bg: '#e0f2fe', text: '#0c4a6e' }, // Sky Cyan
  { bg: '#e0e7ff', text: '#312e81' }, // Indigo
  { bg: '#d1fae5', text: '#065f46' }, // Emerald
  { bg: '#fef3c7', text: '#78350f' }, // Amber
]

export function getAvatarColors(seed: string): { bg: string; text: string } {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length]
}

export const ORDER_STATUSES: OrderStatus[] = [
  'Новая',
  'Подтверждена',
  'В работе',
  'Готова',
  'Выдана',
  'Отменена',
]

export const PAYMENT_STATUSES: PaymentStatus[] = ['Не оплачено', 'Предоплата', 'Оплачено']

export const STATUS_DOT_COLOR: Record<OrderStatus, string> = {
  Новая: 'var(--cyan)',
  Подтверждена: 'var(--accent)',
  'В работе': 'var(--amber)',
  Готова: 'var(--emerald)',
  Выдана: 'var(--indigo)',
  Отменена: 'var(--rose)',
}

export const STATUS_BG_COLOR: Record<OrderStatus, string> = {
  Новая: 'var(--cyan-bg)',
  Подтверждена: 'var(--accent-bg)',
  'В работе': 'var(--amber-bg)',
  Готова: 'var(--emerald-bg)',
  Выдана: 'var(--indigo-bg)',
  Отменена: 'var(--rose-bg)',
}

export function buildWhatsappUrl(phone: string, text: string): string {
  const digits = String(phone || '').replace(/\D/g, '').slice(0, 15)
  const normalized = digits.startsWith('8') && digits.length === 11 ? `7${digits.slice(1)}` : digits
  if (!normalized) return '#'
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text.slice(0, 600))}`
}

export function deriveClients(orders: CrmOrder[]): CrmClientSummary[] {
  const map = new Map<string, CrmClientSummary>()
  for (const order of orders) {
    const key = order.clientPhone.replace(/\D/g, '') || order.clientName.toLowerCase()
    const existing = map.get(key)
    const spent = order.status === 'Отменена' ? 0 : order.totalPrice
    if (!existing) {
      map.set(key, {
        phone: order.clientPhone,
        name: order.clientName,
        cars: order.car ? [order.car] : [],
        ordersCount: 1,
        totalSpent: spent,
        lastVisitDate: order.date,
        orders: [order],
      })
    } else {
      existing.ordersCount += 1
      existing.totalSpent += spent
      if (order.car && !existing.cars.includes(order.car)) {
        existing.cars.push(order.car)
      }
      if (order.date > existing.lastVisitDate) {
        existing.lastVisitDate = order.date
      }
      existing.orders.push(order)
    }
  }
  return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent)
}

/**
 * Neutralizes CSV Formula Injection (OWASP CWE-1236) before Excel/Sheets export.
 */
function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '')
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  return `"${str.replace(/"/g, '""')}"`
}

export function exportOrdersToCsv(orders: CrmOrder[], filename = 'cobalt-crm-orders.csv'): void {
  const header = ['Номер', 'Дата', 'Время', 'Клиент', 'Телефон', 'Авто', 'Услуги', 'Сумма', 'Статус', 'Мастер', 'Оплата']
  const rows = orders.map((o) => [
    o.orderCode || o.id,
    o.date,
    o.time,
    o.clientName,
    o.clientPhone,
    o.car,
    o.services.join('; '),
    String(o.totalPrice),
    o.status,
    o.master,
    o.paymentStatus,
  ])
  const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
