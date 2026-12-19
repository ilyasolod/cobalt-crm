'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { Loader2 } from 'lucide-react'
import { Toaster, toast } from 'sonner'
import {
  createBlockApi,
  createOrderApi,
  deleteBlockApi,
  deleteOrderApi,
  deleteServiceApi,
  fetchBootstrapData,
  logoutSession,
  resetDemoStore,
  restoreSession,
  saveServiceApi,
  updateOrderApi,
  updateSettingsApi,
} from '@/lib/api-client'
import { PAGE_TRANSITION } from '@/lib/motion'
import { exportOrdersToCsv } from '@/lib/utils'
import { LoginScreen } from './LoginScreen'
import { ElasticTopNav } from './ElasticTopNav'
import { FloatingDock } from './FloatingDock'
import { CommandPalette } from './CommandPalette'
import { ActivityDrawer } from './ActivityDrawer'
import { OverviewView } from './OverviewView'
import { OrdersView } from './OrdersView'
import { ClientsView } from './ClientsView'
import { CalendarView } from './CalendarView'
import { FinanceView } from './FinanceView'
import { ServicesView } from './ServicesView'
import { SettingsView } from './SettingsView'
import { OrderDrawer } from './OrderDrawer'
import { NewOrderModal } from './NewOrderModal'
import type {
  ActivityEvent,
  AuthSession,
  CrmBlock,
  CrmBootstrapData,
  CrmOrder,
  CrmService,
  CrmSettings,
  NavTab,
  OrderStatus,
  PaymentStatus,
} from '@/types/crm'

const INITIAL_EVENTS: ActivityEvent[] = [
  {
    id: 'ev-1',
    time: '2 мин',
    title: 'Новый заказ с сайта',
    detail: 'DT-1050 · Toyota Land Cruiser 300',
    tone: 'cyan',
  },
  {
    id: 'ev-2',
    time: '18 мин',
    title: 'Запись подтверждена',
    detail: 'DT-1051 · BMW X5 G05 · Алишер',
    tone: 'blue',
  },
  {
    id: 'ev-3',
    time: '45 мин',
    title: 'Авто готово к выдаче',
    detail: 'DT-1047 · Li L9 Max · 192 000 ₸',
    tone: 'emerald',
  },
]

export const CrmApp: React.FC = () => {
  const [session, setSession] = useState<AuthSession | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [data, setData] = useState<CrmBootstrapData | null>(null)
  const [loading, setLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [activeTab, setActiveTab] = useState<NavTab>('overview')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<CrmOrder | null>(null)
  const [newOrderOpen, setNewOrderOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [activityOpen, setActivityOpen] = useState(false)
  const [events, setEvents] = useState<ActivityEvent[]>(INITIAL_EVENTS)
  const [unreadCount, setUnreadCount] = useState(2)
  const [darkMode, setDarkMode] = useState(true)

  // Theme initialization
  useEffect(() => {
    const saved = localStorage.getItem('cobalt_crm_theme')
    const isDark = saved ? saved === 'dark' : true
    setDarkMode(isDark)
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light')
  }, [])

  const toggleTheme = (dark: boolean) => {
    setDarkMode(dark)
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    localStorage.setItem('cobalt_crm_theme', dark ? 'dark' : 'light')
  }

  // Restore active session
  useEffect(() => {
    restoreSession()
      .then((s) => setSession(s))
      .finally(() => setCheckingSession(false))
  }, [])

  const loadData = useCallback(async (sess: AuthSession, silent = false) => {
    if (silent) setSyncing(true)
    else setLoading(true)
    try {
      const boot = await fetchBootstrapData(sess)
      setData(boot)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Ошибка загрузки данных')
    } finally {
      setLoading(false)
      setSyncing(false)
    }
  }, [])

  useEffect(() => {
    if (session) loadData(session)
  }, [session, loadData])

  // Ctrl+K / Cmd+K palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((o) => !o)
      }
      if (e.key === 'Escape') setCommandOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const pushEvent = (title: string, detail: string, tone: ActivityEvent['tone']) => {
    setEvents((prev) => [{ id: `ev-${Date.now()}`, time: 'сейчас', title, detail, tone }, ...prev])
    setUnreadCount((c) => c + 1)
  }

  const handleCreateOrder = async (payload: Omit<CrmOrder, 'id' | 'orderCode' | 'createdAt'>) => {
    if (!session || !data) return
    try {
      const created = await createOrderApi(session, payload)
      setData({ ...data, bookings: [created, ...data.bookings] })
      pushEvent('Создан заказ', `${created.orderCode} · ${created.car || created.clientName}`, 'blue')
      toast.success(`Заказ ${created.orderCode} создан`)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Не удалось создать заказ')
    }
  }

  const handleUpdateOrder = async (id: string, patch: Partial<CrmOrder>) => {
    if (!session || !data) return
    const prev = data.bookings
    setData({ ...data, bookings: prev.map((o) => (o.id === id ? { ...o, ...patch } : o)) })
    try {
      await updateOrderApi(session, id, patch)
      toast.success('Изменения сохранены')
    } catch (err: unknown) {
      setData({ ...data, bookings: prev })
      toast.error(err instanceof Error ? err.message : 'Ошибка обновления заказа')
    }
  }

  const handleDeleteOrder = async (id: string) => {
    if (!session || !data) return
    const prev = data.bookings
    setData({ ...data, bookings: prev.filter((o) => o.id !== id) })
    try {
      await deleteOrderApi(session, id)
      toast.success('Заказ удалён')
    } catch (err: unknown) {
      setData({ ...data, bookings: prev })
      toast.error(err instanceof Error ? err.message : 'Ошибка удаления заказа')
    }
  }

  const handleSaveService = async (srv: Partial<CrmService> & { name: string }) => {
    if (!session || !data) return
    try {
      const saved = await saveServiceApi(session, srv)
      const exists = data.services.some((s) => s.id === saved.id)
      setData({
        ...data,
        services: exists
          ? data.services.map((s) => (s.id === saved.id ? saved : s))
          : [...data.services, saved],
      })
      toast.success('Услуга сохранена')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Ошибка сохранения услуги')
    }
  }

  const handleDeleteService = async (id: string) => {
    if (!session || !data) return
    const prev = data.services
    setData({ ...data, services: prev.filter((s) => s.id !== id) })
    try {
      await deleteServiceApi(session, id)
      toast.success('Услуга удалена')
    } catch (err: unknown) {
      setData({ ...data, services: prev })
      toast.error(err instanceof Error ? err.message : 'Ошибка удаления услуги')
    }
  }

  const handleAddBlock = async (block: Omit<CrmBlock, 'id'>) => {
    if (!session || !data) return
    try {
      const created = await createBlockApi(session, block)
      setData({ ...data, blocks: [...data.blocks, created] })
      pushEvent('Слот закрыт', `${created.date} · ${created.reason}`, 'amber')
      toast.success('Блокировка добавлена')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Ошибка добавления блокировки')
    }
  }

  const handleDeleteBlock = async (block: CrmBlock) => {
    if (!session || !data) return
    const prev = data.blocks
    setData({ ...data, blocks: prev.filter((b) => b.id !== block.id) })
    try {
      await deleteBlockApi(session, block.id)
      toast.success('Блокировка снята')
    } catch (err: unknown) {
      setData({ ...data, blocks: prev })
      toast.error(err instanceof Error ? err.message : 'Ошибка удаления блокировки')
    }
  }

  const handleSaveSettings = async (patch: Partial<CrmSettings>) => {
    if (!session || !data) return
    try {
      const updated = await updateSettingsApi(session, patch)
      setData({ ...data, settings: updated })
      setSession({ ...session, studioName: updated.studioName })
      toast.success('Настройки сохранены')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Ошибка сохранения настроек')
    }
  }

  const handleLogout = async () => {
    if (session) await logoutSession(session)
    setSession(null)
    setData(null)
  }

  if (checkingSession) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[var(--bg)]">
        <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--accent)' }} />
      </div>
    )
  }

  if (!session) {
    return (
      <MotionConfig reducedMotion="user">
        <Toaster position="top-center" theme={darkMode ? 'dark' : 'light'} />
        <LoginScreen onSuccess={(s) => setSession(s)} />
      </MotionConfig>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      <Toaster position="top-center" theme={darkMode ? 'dark' : 'light'} />

      <div className="relative min-h-dvh flex flex-col">
        <div className="crm-backdrop">
          <img src="/backdrop.webp" alt="" />
        </div>

        <div className="relative z-10 flex flex-col min-h-dvh">
          <ElasticTopNav
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            studioName={data?.settings.studioName || session.studioName}
            unreadCount={unreadCount}
            notifications={events}
            onMarkAllRead={() => setUnreadCount(0)}
            onOpenActivity={() => setActivityOpen(true)}
            onOpenSettings={() => setActiveTab('settings')}
          />

          <FloatingDock
            activeTab={activeTab}
            darkMode={darkMode}
            syncing={syncing}
            onOpenSearch={() => setCommandOpen(true)}
            onNewOrder={() => setNewOrderOpen(true)}
            onOpenClients={() => setActiveTab('clients')}
            onOpenCalendar={() => setActiveTab('calendar')}
            onSync={() => {
              loadData(session, true)
              toast.success('Данные обновлены')
            }}
            onExportCsv={() => data && exportOrdersToCsv(data.bookings)}
            onOpenSettings={() => setActiveTab('settings')}
            onToggleTheme={() => toggleTheme(!darkMode)}
          />

          {/* Generous bottom padding on mobile (pb-28) prevents ANY overlap with FloatingDock */}
          <main className="flex-1 w-full max-w-[1840px] mx-auto px-3 sm:px-4 md:pl-[98px] md:pr-7 pt-3 sm:pt-5 pb-28 md:pb-10 min-w-0">
            {loading || !data ? (
              <div className="s-card p-16 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--accent)' }} />
                <span className="text-xs text-[var(--muted)]">Загрузка данных студии...</span>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={PAGE_TRANSITION}
                >
                  {activeTab === 'overview' && (
                    <OverviewView
                      orders={data.bookings}
                      monthlyGoal={data.settings.monthlyGoal}
                      onSelectOrder={setSelectedOrder}
                      onGoOrders={() => setActiveTab('orders')}
                    />
                  )}
                  {activeTab === 'orders' && (
                    <OrdersView
                      orders={data.bookings}
                      searchQuery={searchQuery}
                      onSearchChange={setSearchQuery}
                      onSelectOrder={setSelectedOrder}
                      onQuickStatusChange={(id, status: OrderStatus) =>
                        handleUpdateOrder(id, { status })
                      }
                      onDeleteOrder={handleDeleteOrder}
                      onNewOrder={() => setNewOrderOpen(true)}
                    />
                  )}
                  {activeTab === 'clients' && (
                    <ClientsView orders={data.bookings} onSelectOrder={setSelectedOrder} />
                  )}
                  {activeTab === 'calendar' && (
                    <CalendarView
                      orders={data.bookings}
                      blocks={data.blocks}
                      settings={data.settings}
                      onSelectOrder={setSelectedOrder}
                      onAddBlock={handleAddBlock}
                      onDeleteBlock={handleDeleteBlock}
                      onNewOrder={() => setNewOrderOpen(true)}
                    />
                  )}
                  {activeTab === 'finance' && (
                    <FinanceView
                      orders={data.bookings}
                      onSelectOrder={setSelectedOrder}
                      onQuickPaymentChange={(id, paymentStatus: PaymentStatus) =>
                        handleUpdateOrder(id, { paymentStatus })
                      }
                    />
                  )}
                  {activeTab === 'services' && (
                    <ServicesView
                      services={data.services}
                      onSaveService={handleSaveService}
                      onDeleteService={handleDeleteService}
                    />
                  )}
                  {activeTab === 'settings' && (
                    <SettingsView
                      settings={data.settings}
                      orders={data.bookings}
                      session={session}
                      darkMode={darkMode}
                      onToggleTheme={toggleTheme}
                      onSave={handleSaveSettings}
                      onResetDemo={() => {
                        setData(resetDemoStore())
                        toast.success('Данные обновлены')
                      }}
                      onLogout={handleLogout}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </main>
        </div>

        <OrderDrawer
          order={selectedOrder}
          services={data?.services || []}
          studioName={data?.settings.studioName || session.studioName}
          onClose={() => setSelectedOrder(null)}
          onSave={handleUpdateOrder}
          onDelete={handleDeleteOrder}
        />

        <NewOrderModal
          open={newOrderOpen}
          services={data?.services || []}
          onClose={() => setNewOrderOpen(false)}
          onCreate={handleCreateOrder}
        />

        <CommandPalette
          open={commandOpen}
          orders={data?.bookings || []}
          onClose={() => setCommandOpen(false)}
          onSelectTab={setActiveTab}
          onSelectOrder={setSelectedOrder}
        />

        <ActivityDrawer
          open={activityOpen}
          events={events}
          onClose={() => setActivityOpen(false)}
        />
      </div>
    </MotionConfig>
  )
}
