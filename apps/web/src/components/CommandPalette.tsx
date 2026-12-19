'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Car, Search, X } from 'lucide-react'
import { MODAL_TRANSITION } from '@/lib/motion'
import { formatMoney, STATUS_DOT_COLOR } from '@/lib/utils'
import { TOP_TABS } from './ElasticTopNav'
import type { CrmOrder, NavTab } from '@/types/crm'

interface CommandPaletteProps {
  open: boolean
  orders: CrmOrder[]
  onClose: () => void
  onSelectTab: (tab: NavTab) => void
  onSelectOrder: (order: CrmOrder) => void
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  orders,
  onClose,
  onSelectTab,
  onSelectOrder,
}) => {
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  const filteredTabs = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return TOP_TABS
    return TOP_TABS.filter((t) => t.label.toLowerCase().includes(q))
  }, [query])

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q
      ? orders.filter(
          (o) =>
            o.orderCode.toLowerCase().includes(q) ||
            o.clientName.toLowerCase().includes(q) ||
            o.car.toLowerCase().includes(q) ||
            o.clientPhone.includes(q),
        )
      : orders
    return list.slice(0, 6)
  }, [orders, query])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[8vh] sm:pt-[12vh] px-3 sm:px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={MODAL_TRANSITION}
            className="s-float relative z-10 w-full max-w-[600px] rounded-[22px] overflow-hidden"
          >
            <div className="px-4 py-3.5 border-b border-[var(--line)] flex items-center gap-2.5">
              <Search className="w-4 h-4 text-[var(--faint)] shrink-0" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск разделов, заказов, авто..."
                className="flex-1 min-w-0 bg-transparent text-[16px] sm:text-sm text-[var(--text)] placeholder:text-[var(--faint)] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть поиск"
                className="w-8 h-8 rounded-full bg-[var(--well)] flex items-center justify-center sm:hidden cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
              <kbd className="hidden sm:inline px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--well)] text-[var(--faint)] border border-[var(--line)]">
                esc
              </kbd>
            </div>

            <div className="p-3 max-h-[65dvh] overflow-y-auto overflow-x-hidden space-y-4">
              {filteredTabs.length > 0 && (
                <div>
                  <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--faint)]">
                    Разделы
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {filteredTabs.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onSelectTab(t.id)
                          onClose()
                        }}
                        className="pressable px-3 py-2.5 rounded-[14px] text-left text-xs font-semibold flex items-center justify-between hover:bg-[var(--well)] cursor-pointer"
                      >
                        <span className="truncate">{t.label}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--faint)] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--faint)]">
                  Заказы и клиенты
                </div>
                <div className="space-y-1">
                  {filteredOrders.length === 0 ? (
                    <div className="px-3 py-6 text-center text-xs text-[var(--faint)]">
                      Ничего не найдено
                    </div>
                  ) : (
                    filteredOrders.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          onSelectOrder(o)
                          onClose()
                        }}
                        className="pressable w-full px-3 py-2.5 rounded-[14px] hover:bg-[var(--well)] flex items-center justify-between gap-2.5 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ background: STATUS_DOT_COLOR[o.status] }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate flex items-center gap-1.5">
                              <span className="tnum text-[var(--muted)]">{o.orderCode}</span>
                              <span>·</span>
                              <Car className="w-3.5 h-3.5 text-[var(--faint)] shrink-0" />
                              <span className="truncate">{o.car || 'Авто'}</span>
                            </div>
                            <div className="text-[11px] text-[var(--faint)] truncate">
                              {o.clientName}
                            </div>
                          </div>
                        </div>
                        <span className="tnum text-xs font-bold shrink-0">
                          {formatMoney(o.totalPrice)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
