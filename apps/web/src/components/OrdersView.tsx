'use client'

import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Car,
  Download,
  Inbox,
  LayoutGrid,
  List,
  MessageCircle,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { ROW_TRANSITION } from '@/lib/motion'
import {
  buildWhatsappUrl,
  cn,
  exportOrdersToCsv,
  formatDateShort,
  formatMoney,
  getAvatarColors,
  getInitials,
  ORDER_STATUSES,
  STATUS_BG_COLOR,
  STATUS_DOT_COLOR,
} from '@/lib/utils'
import type { CrmOrder, OrderStatus } from '@/types/crm'

interface OrdersViewProps {
  orders: CrmOrder[]
  searchQuery: string
  onSearchChange: (q: string) => void
  onSelectOrder: (order: CrmOrder) => void
  onQuickStatusChange: (orderId: string, status: OrderStatus) => void
  onDeleteOrder: (orderId: string) => void
  onNewOrder: () => void
}

const BOARD_STAGES: OrderStatus[] = ['Новая', 'Подтверждена', 'В работе', 'Готова']

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  searchQuery,
  onSearchChange,
  onSelectOrder,
  onQuickStatusChange,
  onDeleteOrder,
  onNewOrder,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list')
  const [masterFilter, setMasterFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const masters = useMemo(() => {
    const set = new Set<string>()
    for (const o of orders) {
      if (o.master) set.add(o.master)
    }
    return Array.from(set)
  }, [orders])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return orders.filter((o) => {
      if (masterFilter !== 'all' && o.master !== masterFilter) return false
      if (statusFilter !== 'all' && o.status !== statusFilter) return false
      if (!q) return true
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.clientName.toLowerCase().includes(q) ||
        o.clientPhone.includes(q) ||
        o.car.toLowerCase().includes(q) ||
        o.services.join(' ').toLowerCase().includes(q)
      )
    })
  }, [orders, masterFilter, statusFilter, searchQuery])

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.03em] leading-[1.05]">
            Заказы
          </h1>
          <p className="text-xs text-[var(--faint)] mt-1">
            Всего: <span className="tnum font-semibold text-[var(--muted)]">{filtered.length}</span> записей
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="s-pill-bar p-1 inline-flex items-center gap-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                'pressable px-3 h-8 rounded-full flex items-center gap-1.5 cursor-pointer',
                viewMode === 'list' ? 'bg-[var(--accent)] text-white' : 'text-[var(--muted)]',
              )}
            >
              <List className="w-3.5 h-3.5" />
              Список
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={cn(
                'pressable px-3 h-8 rounded-full flex items-center gap-1.5 cursor-pointer',
                viewMode === 'board' ? 'bg-[var(--accent)] text-white' : 'text-[var(--muted)]',
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Канбан
            </button>
          </div>

          <button
            type="button"
            onClick={() => exportOrdersToCsv(filtered)}
            className="s-btn-ghost h-10 px-3.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            type="button"
            onClick={onNewOrder}
            className="s-btn-primary h-10 px-4 text-xs sm:text-[13.5px] flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            Новый заказ
          </button>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="s-card p-3 sm:p-4 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[var(--faint)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Поиск по номеру, клиенту, авто..."
            className="s-input w-full h-10 pl-10 pr-3.5"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2 shrink-0">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
            className="s-input h-10 px-3 text-xs font-semibold cursor-pointer"
          >
            <option value="all" style={{ background: '#0f172a', color: '#f1f5f9' }}>Все статусы</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s} style={{ background: '#0f172a', color: '#f1f5f9' }}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={masterFilter}
            onChange={(e) => setMasterFilter(e.target.value)}
            className="s-input h-10 px-3 text-xs font-semibold cursor-pointer"
          >
            <option value="all" style={{ background: '#0f172a', color: '#f1f5f9' }}>Все мастера</option>
            {masters.map((m) => (
              <option key={m} value={m} style={{ background: '#0f172a', color: '#f1f5f9' }}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="s-card p-12 text-center space-y-2">
          <Inbox className="w-8 h-8 mx-auto text-[var(--faint)]" />
          <div className="text-sm font-semibold">Заказы не найдены</div>
          <p className="text-xs text-[var(--faint)]">Попробуйте сбросить фильтры или создайте новый заказ</p>
        </div>
      ) : viewMode === 'board' ? (
        /* Horizontally snap-scrollable Kanban Board on mobile; 4-col on xl desktop */
        <div className="flex xl:grid xl:grid-cols-4 gap-3 overflow-x-auto pb-2 snap-x snap-mandatory">
          {BOARD_STAGES.map((stage) => {
            const list = filtered.filter((o) => o.status === stage)
            const stageSum = list.reduce((a, b) => a + b.totalPrice, 0)
            return (
              <div
                key={stage}
                className="s-card p-3.5 space-y-3 min-w-[272px] w-[82vw] sm:w-[300px] xl:w-auto xl:min-w-0 shrink-0 snap-start flex flex-col"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--line)]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ background: STATUS_DOT_COLOR[stage] }}
                    />
                    <span className="text-[13.5px] font-bold truncate">{stage}</span>
                    <span className="tnum text-xs text-[var(--faint)]">{list.length}</span>
                  </div>
                  <span className="tnum text-xs font-semibold text-[var(--muted)] shrink-0">
                    {formatMoney(stageSum)}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  <AnimatePresence initial={false}>
                    {list.map((order) => (
                      <motion.button
                        key={order.id}
                        layout="position"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={ROW_TRANSITION}
                        type="button"
                        onClick={() => onSelectOrder(order)}
                        className="pressable w-full p-3.5 rounded-[14px] border border-[var(--line)] hover:border-[var(--line-2)] text-left space-y-2 cursor-pointer"
                        style={{ background: STATUS_BG_COLOR[order.status] }}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--faint)]">
                          <span className="tnum font-bold text-[var(--text)]">{order.orderCode}</span>
                          <span className="tnum">{formatDateShort(order.date)} · {order.time}</span>
                        </div>
                        <div className="text-[14px] font-bold truncate flex items-center gap-1.5">
                          <Car className="w-3.5 h-3.5 text-[var(--faint)] shrink-0" />
                          <span className="truncate">{order.car || 'Авто'}</span>
                        </div>
                        <div className="text-xs text-[var(--muted)] truncate">
                          {order.services.join(', ')}
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--line)] text-xs">
                          <span className="text-[var(--muted)] truncate">{order.clientName}</span>
                          <span className="tnum font-bold shrink-0">{formatMoney(order.totalPrice)}</span>
                        </div>
                      </motion.button>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <>
          {/* Mobile Cards (NO cramped table on phones!) */}
          <div className="grid grid-cols-1 gap-2.5 md:hidden">
            {filtered.map((o) => {
              const av = getAvatarColors(o.clientName)
              return (
                <div
                  key={o.id}
                  onClick={() => onSelectOrder(o)}
                  className="s-card p-4 space-y-3 cursor-pointer active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="tnum text-xs font-bold text-[var(--accent-text)]">
                        {o.orderCode}
                      </span>
                      <span className="tnum text-xs text-[var(--faint)]">
                        {formatDateShort(o.date)} · {o.time}
                      </span>
                    </div>
                    <span className="tnum text-[14.5px] font-bold shrink-0">
                      {formatMoney(o.totalPrice)}
                    </span>
                  </div>

                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center shrink-0"
                      style={{ background: av.bg, color: av.text }}
                    >
                      {getInitials(o.clientName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14.5px] font-bold truncate">{o.car || 'Авто'}</div>
                      <div className="text-xs text-[var(--muted)] truncate">
                        {o.clientName} {o.master ? `· ${o.master}` : ''}
                      </div>
                      <div className="text-xs text-[var(--faint)] truncate mt-0.5">
                        {o.services.join(', ')}
                      </div>
                    </div>
                  </div>

                  <div
                    className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--line)]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="relative inline-flex items-center flex-1 min-w-0 max-w-[190px]">
                      <span
                        className="w-2 h-2 rounded-full absolute left-3 pointer-events-none"
                        style={{ background: STATUS_DOT_COLOR[o.status] }}
                      />
                      <select
                        value={o.status}
                        onChange={(e) => onQuickStatusChange(o.id, e.target.value as OrderStatus)}
                        className="appearance-none w-full pl-7 pr-6 h-8 rounded-full text-xs font-semibold bg-[var(--well)] border border-[var(--line)] focus:outline-none"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st} style={{ background: '#0f172a', color: '#f1f5f9' }}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={buildWhatsappUrl(o.clientPhone, `Здравствуйте, ${o.clientName}! По заказу ${o.orderCode} (${o.car}).`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="WhatsApp"
                        className="w-8 h-8 rounded-full bg-[var(--emerald-bg)] text-[var(--emerald)] flex items-center justify-center"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          confirmDeleteId === o.id ? onDeleteOrder(o.id) : setConfirmDeleteId(o.id)
                        }
                        aria-label="Удалить"
                        className={cn(
                          'h-8 px-2.5 rounded-full text-xs font-semibold flex items-center justify-center cursor-pointer',
                          confirmDeleteId === o.id
                            ? 'bg-[var(--rose)] text-white'
                            : 'bg-[var(--well)] text-[var(--faint)]',
                        )}
                      >
                        {confirmDeleteId === o.id ? 'Да?' : <Trash2 className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Desktop Glass Table */}
          <div className="hidden md:block s-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[740px]">
                <thead>
                  <tr className="border-b border-[var(--line)] text-xs text-[var(--faint)]">
                    <th className="py-3.5 pl-5 pr-3">Код</th>
                    <th className="py-3.5 px-3">Авто и услуги</th>
                    <th className="py-3.5 px-3">Клиент</th>
                    <th className="py-3.5 px-3">Дата</th>
                    <th className="py-3.5 px-3">Статус</th>
                    <th className="py-3.5 px-3 text-right">Сумма</th>
                    <th className="py-3.5 pl-3 pr-5 text-right">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)] text-[13.5px]">
                  {filtered.map((o) => {
                    const av = getAvatarColors(o.clientName)
                    return (
                      <tr
                        key={o.id}
                        onClick={() => onSelectOrder(o)}
                        className="hover:bg-[var(--well)] cursor-pointer transition-colors"
                      >
                        <td className="py-3 pl-5 pr-3 tnum font-bold text-[var(--accent-text)] whitespace-nowrap">
                          {o.orderCode}
                        </td>
                        <td className="py-3 px-3 max-w-[240px]">
                          <div className="font-semibold truncate">{o.car || 'Авто'}</div>
                          <div className="text-xs text-[var(--faint)] truncate">
                            {o.services.join(', ')}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="w-7 h-7 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0"
                              style={{ background: av.bg, color: av.text }}
                            >
                              {getInitials(o.clientName)}
                            </span>
                            <div className="min-w-0">
                              <div className="font-medium truncate">{o.clientName}</div>
                              <div className="text-[11px] text-[var(--faint)]">{o.master || 'Не назначен'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 tnum text-xs text-[var(--muted)] whitespace-nowrap">
                          {formatDateShort(o.date)} · {o.time}
                        </td>
                        <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                          <div className="relative inline-flex items-center">
                            <span
                              className="w-2 h-2 rounded-full absolute left-3 pointer-events-none"
                              style={{ background: STATUS_DOT_COLOR[o.status] }}
                            />
                            <select
                              value={o.status}
                              onChange={(e) => onQuickStatusChange(o.id, e.target.value as OrderStatus)}
                              className="appearance-none pl-7 pr-5 py-1.5 rounded-full text-xs font-semibold bg-[var(--well)] border border-[var(--line)] cursor-pointer focus:outline-none"
                            >
                              {ORDER_STATUSES.map((st) => (
                                <option key={st} value={st} style={{ background: '#0f172a', color: '#f1f5f9' }}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right tnum font-bold whitespace-nowrap">
                          {formatMoney(o.totalPrice)}
                        </td>
                        <td
                          className="py-3 pl-3 pr-5 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={buildWhatsappUrl(o.clientPhone, `Здравствуйте, ${o.clientName}! По заказу ${o.orderCode}.`)}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="WhatsApp"
                              className="pressable w-8 h-8 rounded-full bg-[var(--emerald-bg)] text-[var(--emerald)] flex items-center justify-center"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                confirmDeleteId === o.id ? onDeleteOrder(o.id) : setConfirmDeleteId(o.id)
                              }
                              aria-label="Удалить заказ"
                              className={cn(
                                'pressable h-8 px-2.5 rounded-full text-xs font-semibold flex items-center justify-center cursor-pointer',
                                confirmDeleteId === o.id
                                  ? 'bg-[var(--rose)] text-white'
                                  : 'hover:bg-[var(--rose-bg)] text-[var(--faint)] hover:text-[var(--rose)]',
                              )}
                            >
                              {confirmDeleteId === o.id ? 'Удалить?' : <Trash2 className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
