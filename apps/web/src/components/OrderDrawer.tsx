'use client'

import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Check,
  MessageCircle,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import { DRAWER_TRANSITION } from '@/lib/motion'
import {
  buildWhatsappUrl,
  cn,
  formatMoney,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  STATUS_DOT_COLOR,
} from '@/lib/utils'
import type { CrmOrder, CrmService, OrderStatus, PaymentStatus } from '@/types/crm'

interface OrderDrawerProps {
  order: CrmOrder | null
  services: CrmService[]
  studioName: string
  onClose: () => void
  onSave: (id: string, patch: Partial<CrmOrder>) => void
  onDelete: (id: string) => void
}

export const OrderDrawer: React.FC<OrderDrawerProps> = ({
  order,
  services,
  studioName,
  onClose,
  onSave,
  onDelete,
}) => {
  const [draft, setDraft] = useState<CrmOrder | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    setDraft(order ? { ...order, services: [...order.services] } : null)
    setConfirmDelete(false)
  }, [order])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (order) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [order, onClose])

  const toggleService = (srv: CrmService) => {
    if (!draft) return
    const exists = draft.services.includes(srv.name)
    const nextServices = exists
      ? draft.services.filter((s) => s !== srv.name)
      : [...draft.services, srv.name]
    const delta = exists ? -srv.price : srv.price
    setDraft({
      ...draft,
      services: nextServices,
      totalPrice: Math.max(0, (draft.totalPrice || 0) + delta),
    })
  }

  const handleSave = () => {
    if (!draft) return
    onSave(draft.id, {
      status: draft.status,
      paymentStatus: draft.paymentStatus,
      clientName: draft.clientName,
      clientPhone: draft.clientPhone,
      car: draft.car,
      date: draft.date,
      time: draft.time,
      endTime: draft.endTime,
      master: draft.master,
      services: draft.services,
      totalPrice: Number(draft.totalPrice) || 0,
      comment: draft.comment,
      note: draft.note,
    })
    onClose()
  }

  return (
    <AnimatePresence>
      {order && draft && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end sm:p-3">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-[3px]"
          />
          <motion.aside
            initial={{ x: 0, y: '100%' }}
            animate={{ x: 0, y: 0 }}
            exit={{ x: 0, y: '100%' }}
            transition={DRAWER_TRANSITION}
            className="s-float relative z-10 w-full sm:max-w-[460px] max-h-[92dvh] sm:max-h-full sm:h-full rounded-t-[26px] sm:rounded-[26px] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ background: STATUS_DOT_COLOR[draft.status] }}
                  />
                  <h2 className="text-[18px] font-bold tnum">{draft.orderCode}</h2>
                </div>
                <p className="text-xs text-[var(--faint)] truncate">{draft.car || 'Автомобиль'}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={buildWhatsappUrl(
                    draft.clientPhone,
                    `Здравствуйте, ${draft.clientName}! Пишем из ${studioName} по заказу ${draft.orderCode} (${draft.car}).`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Открыть WhatsApp"
                  className="pressable w-9 h-9 rounded-full bg-[var(--emerald-bg)] text-[var(--emerald)] flex items-center justify-center"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть"
                  className="pressable w-9 h-9 rounded-full bg-[var(--well)] hover:bg-[var(--well-hover)] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden p-5 space-y-4">
              {/* Status Pills */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--muted)]">Статус заказа</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {ORDER_STATUSES.map((st) => {
                    const active = draft.status === st
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setDraft({ ...draft, status: st as OrderStatus })}
                        className={cn(
                          'pressable h-9 px-2.5 rounded-full text-xs font-semibold border cursor-pointer truncate',
                          active
                            ? 'bg-[var(--accent)] text-white border-transparent'
                            : 'bg-[var(--well)] border-[var(--line)] text-[var(--muted)]',
                        )}
                      >
                        {st}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Payment Status */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--muted)]">Оплата</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {PAYMENT_STATUSES.map((ps) => {
                    const active = draft.paymentStatus === ps
                    return (
                      <button
                        key={ps}
                        type="button"
                        onClick={() => setDraft({ ...draft, paymentStatus: ps as PaymentStatus })}
                        className={cn(
                          'pressable h-9 px-2 rounded-full text-[11.5px] font-semibold border cursor-pointer truncate',
                          active
                            ? 'bg-[var(--accent)] text-white border-transparent'
                            : 'bg-[var(--well)] border-[var(--line)] text-[var(--muted)]',
                        )}
                      >
                        {ps}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Core Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Клиент</label>
                  <input
                    type="text"
                    value={draft.clientName}
                    onChange={(e) => setDraft({ ...draft, clientName: e.target.value })}
                    className="s-input h-11 px-3.5"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Телефон</label>
                  <input
                    type="text"
                    value={draft.clientPhone}
                    onChange={(e) => setDraft({ ...draft, clientPhone: e.target.value })}
                    className="s-input h-11 px-3.5 tnum"
                  />
                </div>
                <div className="space-y-1.5 min-w-0 sm:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Автомобиль</label>
                  <input
                    type="text"
                    value={draft.car}
                    onChange={(e) => setDraft({ ...draft, car: e.target.value })}
                    className="s-input h-11 px-3.5"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Дата</label>
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    className="s-input h-11 px-3.5 tnum"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Время</label>
                  <input
                    type="time"
                    value={draft.time}
                    onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                    className="s-input h-11 px-3.5 tnum"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Мастер</label>
                  <input
                    type="text"
                    value={draft.master}
                    onChange={(e) => setDraft({ ...draft, master: e.target.value })}
                    placeholder="Имя мастера"
                    className="s-input h-11 px-3.5"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Сумма (₸)</label>
                  <input
                    type="number"
                    min={0}
                    value={draft.totalPrice}
                    onChange={(e) => setDraft({ ...draft, totalPrice: Number(e.target.value) })}
                    className="s-input h-11 px-3.5 tnum font-bold"
                  />
                </div>
              </div>

              {/* Services Picker */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[var(--muted)]">Услуги</label>
                <div className="space-y-1.5">
                  {services.map((srv) => {
                    const checked = draft.services.includes(srv.name)
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => toggleService(srv)}
                        className={cn(
                          'w-full px-3 py-2.5 rounded-[12px] border text-left flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors',
                          checked
                            ? 'bg-[var(--accent-bg)] border-[var(--accent)] text-[var(--text)]'
                            : 'bg-[var(--well)] border-[var(--line)] text-[var(--muted)]',
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={cn(
                              'w-4 h-4 rounded-md border flex items-center justify-center shrink-0',
                              checked
                                ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                                : 'border-[var(--line-2)]',
                            )}
                          >
                            {checked && <Check className="w-3 h-3" strokeWidth={3} />}
                          </span>
                          <span className="truncate font-semibold">{srv.name}</span>
                        </div>
                        <span className="tnum shrink-0 font-semibold">{formatMoney(srv.price)}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--muted)]">Заметка для студии</label>
                <textarea
                  rows={2}
                  value={draft.note}
                  onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                  className="s-input w-full p-3 resize-none"
                />
              </div>
            </div>

            {/* Sticky Footer */}
            <div
              style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
              className="px-5 pt-3 border-t border-[var(--line)] flex items-center gap-2 shrink-0 bg-[var(--glass-3)]"
            >
              <button
                type="button"
                onClick={() => {
                  if (confirmDelete) {
                    onDelete(draft.id)
                    onClose()
                  } else {
                    setConfirmDelete(true)
                  }
                }}
                className={cn(
                  'pressable h-11 px-3.5 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0',
                  confirmDelete
                    ? 'bg-[var(--rose)] text-white'
                    : 'bg-[var(--rose-bg)] text-[var(--rose)]',
                )}
              >
                <Trash2 className="w-4 h-4" />
                {confirmDelete ? 'Точно?' : ''}
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="s-btn-primary flex-1 h-11 text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Сохранить ({formatMoney(draft.totalPrice)})
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
