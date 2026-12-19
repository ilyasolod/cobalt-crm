import type {
  AuthSession,
  CrmBlock,
  CrmBootstrapData,
  CrmOrder,
  CrmService,
  CrmSettings,
  OrderStatus,
  PaymentStatus,
} from '@/types/crm'
import { createDemoBootstrapData } from './demo-data'

const API_URL = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '')
// Demo Mode is fail-closed: it must be enabled explicitly AND only works without a real API.
const DEMO_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE === 'true'
const DEMO_STORAGE_KEY = 'cobalt_crm_demo_data_v2'
const DEMO_SESSION_KEY = 'cobalt_crm_demo_session_v1'

// Access token lives ONLY in memory (never localStorage!) to eliminate XSS token theft
let inMemoryAccessToken: string | null = null

interface RefreshResult {
  accessToken: string
  user: {
    username: string
    displayName: string
    role: AuthSession['role']
    studioName: string
  }
}

// Single-flight refresh: concurrent 401 retries share one /auth/refresh request instead of
// racing each other with the same rotating refresh cookie (which would trigger reuse detection).
let refreshInFlight: Promise<RefreshResult | null> | null = null

export function hasConfiguredApi(): boolean {
  return Boolean(API_URL)
}

export function isDemoAllowed(): boolean {
  return DEMO_ENABLED && !API_URL
}

// Enum mappers between Russian UI labels and PostgreSQL/Prisma enums
const STATUS_TO_API: Record<OrderStatus, string> = {
  Новая: 'NEW',
  Подтверждена: 'CONFIRMED',
  'В работе': 'IN_PROGRESS',
  Готова: 'READY',
  Выдана: 'COMPLETED',
  Отменена: 'CANCELLED',
}

const API_TO_STATUS: Record<string, OrderStatus> = {
  NEW: 'Новая',
  CONFIRMED: 'Подтверждена',
  IN_PROGRESS: 'В работе',
  READY: 'Готова',
  COMPLETED: 'Выдана',
  CANCELLED: 'Отменена',
}

const PAYMENT_TO_API: Record<PaymentStatus, string> = {
  'Не оплачено': 'UNPAID',
  Предоплата: 'PREPAID',
  Оплачено: 'PAID',
}

const API_TO_PAYMENT: Record<string, PaymentStatus> = {
  UNPAID: 'Не оплачено',
  PREPAID: 'Предоплата',
  PAID: 'Оплачено',
}

function mapApiOrder(raw: Record<string, unknown>): CrmOrder {
  return {
    id: String(raw.id),
    orderCode: String(raw.orderCode || raw.id),
    createdAt: String(raw.createdAt || new Date().toISOString()),
    date: String(raw.date || ''),
    time: String(raw.time || ''),
    endTime: String(raw.endTime || raw.time || ''),
    clientName: String(raw.clientName || ''),
    clientPhone: String(raw.clientPhone || ''),
    car: String(raw.car || ''),
    services: Array.isArray(raw.services) ? raw.services.map(String) : [],
    totalPrice: Number(raw.totalPrice || 0),
    status: API_TO_STATUS[String(raw.status)] || 'Новая',
    comment: String(raw.comment || ''),
    note: String(raw.note || ''),
    master: String(raw.master || ''),
    paymentStatus: API_TO_PAYMENT[String(raw.paymentStatus)] || 'Не оплачено',
  }
}

function getDemoStore(): CrmBootstrapData {
  if (typeof window === 'undefined') return createDemoBootstrapData()
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY)
    if (raw) return JSON.parse(raw) as CrmBootstrapData
  } catch {
    // reset corrupted storage
  }
  const fresh = createDemoBootstrapData()
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh))
  return fresh
}

function saveDemoStore(data: CrmBootstrapData): void {
  data.syncedAt = new Date().toISOString()
  if (typeof window !== 'undefined') {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data))
  }
}

export function resetDemoStore(): CrmBootstrapData {
  const fresh = createDemoBootstrapData()
  saveDemoStore(fresh)
  return fresh
}

async function apiRequest<T>(path: string, init: RequestInit = {}, retryOn401 = true): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (inMemoryAccessToken) {
    headers.set('Authorization', `Bearer ${inMemoryAccessToken}`)
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include', // sends httpOnly refresh cookie
  })

  if (res.status === 401 && retryOn401 && !path.startsWith('/auth/')) {
    const refreshed = await tryRefreshToken()
    if (refreshed) {
      return apiRequest<T>(path, init, false)
    }
  }

  const json = await res.json().catch(() => null)
  if (!res.ok || !json?.ok) {
    const msg = Array.isArray(json?.message)
      ? json.message.join(', ')
      : json?.message || `Ошибка сервера (${res.status})`
    throw new Error(msg)
  }
  return json.data as T
}

async function requestRefresh(): Promise<RefreshResult | null> {
  if (!API_URL) return null
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
    if (!res.ok) return null
    const json = await res.json()
    if (json?.ok && json.data?.accessToken && json.data?.user) {
      inMemoryAccessToken = json.data.accessToken
      return { accessToken: json.data.accessToken, user: json.data.user }
    }
  } catch {
    // offline
  }
  return null
}

function refreshSessionOnce(): Promise<RefreshResult | null> {
  if (!refreshInFlight) {
    refreshInFlight = requestRefresh().finally(() => {
      refreshInFlight = null
    })
  }
  return refreshInFlight
}

async function tryRefreshToken(): Promise<boolean> {
  const refreshed = await refreshSessionOnce()
  return Boolean(refreshed)
}

export async function restoreSession(): Promise<AuthSession | null> {
  if (API_URL) {
    const refreshed = await refreshSessionOnce()
    if (refreshed) {
      return {
        mode: 'api',
        username: refreshed.user.username,
        displayName: refreshed.user.displayName,
        role: refreshed.user.role,
        studioName: refreshed.user.studioName,
      }
    }
  }

  if (typeof window !== 'undefined' && isDemoAllowed()) {
    const saved = sessionStorage.getItem(DEMO_SESSION_KEY)
    if (saved) {
      try {
        return JSON.parse(saved) as AuthSession
      } catch {
        sessionStorage.removeItem(DEMO_SESSION_KEY)
      }
    }
  }
  return null
}

export async function loginWithCredentials(username: string, password: string): Promise<AuthSession> {
  if (API_URL) {
    const data = await apiRequest<{
      accessToken: string
      user: {
        username: string
        displayName: string
        role: AuthSession['role']
        studioName: string
      }
    }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      },
      false,
    )
    inMemoryAccessToken = data.accessToken
    return {
      mode: 'api',
      username: data.user.username,
      displayName: data.user.displayName,
      role: data.user.role,
      studioName: data.user.studioName,
    }
  }

  // Offline/static showcase mode ONLY (never used when NestJS API is configured).
  // It has no server-side protection: any non-empty credentials open the local fake dataset.
  if (!isDemoAllowed()) {
    throw new Error('Сервер API не настроен')
  }
  if (!username.trim() || !password) {
    throw new Error('Введите логин и пароль')
  }
  return enterDemoSession()
}

export function enterDemoSession(): AuthSession {
  const session: AuthSession = {
    mode: 'demo',
    username: 'Admin',
    displayName: 'Администратор студии',
    role: 'OWNER',
    studioName: getDemoStore().settings.studioName,
  }
  if (typeof window !== 'undefined') {
    sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session))
  }
  return session
}

export async function logoutSession(session: AuthSession): Promise<void> {
  inMemoryAccessToken = null
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(DEMO_SESSION_KEY)
  }
  if (session.mode === 'api' && API_URL) {
    await fetch(`${API_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    }).catch(() => {})
  }
}

export async function fetchBootstrapData(session: AuthSession): Promise<CrmBootstrapData> {
  if (session.mode === 'demo') return getDemoStore()

  const [settings, services, orders, blocks] = await Promise.all([
    apiRequest<CrmSettings>('/studios/me'),
    apiRequest<CrmService[]>('/services'),
    apiRequest<Record<string, unknown>[]>('/orders'),
    apiRequest<CrmBlock[]>('/blocks'),
  ])

  return {
    settings: {
      studioName: settings.studioName || (settings as unknown as { name?: string }).name || 'Studio CRM',
      address: settings.address || '',
      whatsapp: settings.whatsapp || '',
      ownerEmail: settings.ownerEmail || '',
      openTime: settings.openTime || '09:00',
      closeTime: settings.closeTime || '20:00',
      boxesCount: Number(settings.boxesCount || 3),
      slotStepMin: Number(settings.slotStepMin || 30),
      maxDaysAhead: Number(settings.maxDaysAhead || 30),
      monthlyGoal: Number(settings.monthlyGoal || 1500000),
    },
    services,
    bookings: orders.map(mapApiOrder),
    blocks,
    syncedAt: new Date().toISOString(),
  }
}

export async function createOrderApi(
  session: AuthSession,
  payload: Omit<CrmOrder, 'id' | 'orderCode' | 'createdAt'>,
): Promise<CrmOrder> {
  if (session.mode === 'demo') {
    const store = getDemoStore()
    const num = 1054 + store.bookings.length
    const order: CrmOrder = {
      ...payload,
      id: `ord-${Date.now()}`,
      orderCode: `DT-${num}`,
      createdAt: new Date().toISOString(),
    }
    store.bookings = [order, ...store.bookings]
    saveDemoStore(store)
    return order
  }

  const created = await apiRequest<Record<string, unknown>>('/orders', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      status: STATUS_TO_API[payload.status],
      paymentStatus: PAYMENT_TO_API[payload.paymentStatus],
    }),
  })
  return mapApiOrder(created)
}

export async function updateOrderApi(
  session: AuthSession,
  id: string,
  patch: Partial<CrmOrder>,
): Promise<void> {
  if (session.mode === 'demo') {
    const store = getDemoStore()
    store.bookings = store.bookings.map((o) => (o.id === id ? { ...o, ...patch } : o))
    saveDemoStore(store)
    return
  }

  const body: Record<string, unknown> = { ...patch }
  delete body.id
  delete body.orderCode
  delete body.createdAt
  if (patch.status) body.status = STATUS_TO_API[patch.status]
  if (patch.paymentStatus) body.paymentStatus = PAYMENT_TO_API[patch.paymentStatus]

  await apiRequest(`/orders/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export async function deleteOrderApi(session: AuthSession, id: string): Promise<void> {
  if (session.mode === 'demo') {
    const store = getDemoStore()
    store.bookings = store.bookings.filter((o) => o.id !== id)
    saveDemoStore(store)
    return
  }
  await apiRequest(`/orders/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function saveServiceApi(
  session: AuthSession,
  payload: Partial<CrmService> & { name: string },
): Promise<CrmService> {
  if (session.mode === 'demo') {
    const store = getDemoStore()
    const item: CrmService = {
      id: payload.id || `srv-${Date.now()}`,
      name: payload.name,
      price: Number(payload.price || 0),
      durationMin: Number(payload.durationMin || 60),
      description: payload.description || '',
      active: payload.active ?? true,
    }
    const exists = store.services.some((s) => s.id === item.id)
    store.services = exists
      ? store.services.map((s) => (s.id === item.id ? item : s))
      : [...store.services, item]
    saveDemoStore(store)
    return item
  }

  const body = {
    name: payload.name,
    price: Number(payload.price || 0),
    durationMin: Number(payload.durationMin || 60),
    description: payload.description || '',
    active: payload.active ?? true,
  }
  if (payload.id) {
    return apiRequest<CrmService>(`/services/${encodeURIComponent(payload.id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    })
  }
  return apiRequest<CrmService>('/services', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export async function deleteServiceApi(session: AuthSession, id: string): Promise<void> {
  if (session.mode === 'demo') {
    const store = getDemoStore()
    store.services = store.services.filter((s) => s.id !== id)
    saveDemoStore(store)
    return
  }
  await apiRequest(`/services/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function createBlockApi(
  session: AuthSession,
  payload: Omit<CrmBlock, 'id'>,
): Promise<CrmBlock> {
  if (session.mode === 'demo') {
    const store = getDemoStore()
    const created: CrmBlock = { ...payload, id: `blk-${Date.now()}` }
    store.blocks = [...store.blocks, created]
    saveDemoStore(store)
    return created
  }
  return apiRequest<CrmBlock>('/blocks', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function deleteBlockApi(session: AuthSession, id: string): Promise<void> {
  if (session.mode === 'demo') {
    const store = getDemoStore()
    store.blocks = store.blocks.filter((b) => b.id !== id)
    saveDemoStore(store)
    return
  }
  await apiRequest(`/blocks/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function updateSettingsApi(
  session: AuthSession,
  patch: Partial<CrmSettings>,
): Promise<CrmSettings> {
  if (session.mode === 'demo') {
    const store = getDemoStore()
    store.settings = { ...store.settings, ...patch }
    saveDemoStore(store)
    return store.settings
  }
  const body: Record<string, unknown> = { ...patch }
  if (patch.studioName !== undefined) {
    body.name = patch.studioName
    delete body.studioName
  }
  const updated = await apiRequest<Record<string, unknown>>('/studios/me', {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
  return {
    studioName: String(updated.name || patch.studioName || ''),
    address: String(updated.address || ''),
    whatsapp: String(updated.whatsapp || ''),
    ownerEmail: String(updated.ownerEmail || ''),
    openTime: String(updated.openTime || '09:00'),
    closeTime: String(updated.closeTime || '20:00'),
    boxesCount: Number(updated.boxesCount || 3),
    slotStepMin: Number(updated.slotStepMin || 30),
    maxDaysAhead: Number(updated.maxDaysAhead || 30),
    monthlyGoal: Number(updated.monthlyGoal || 1500000),
  }
}
