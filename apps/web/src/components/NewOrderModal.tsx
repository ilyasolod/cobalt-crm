'use client'

import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Plus, X } from 'lucide-react'
import { MODAL_TRANSITION } from '@/lib/motion'
import { cn, formatMoney, getTodayIso } from '@/lib/utils'
import type { CrmOrder, CrmService } from '@/types/crm'

interface NewOrderModalProps {
  open: boolean
  services: CrmService[]
  onClose: () => void
  onCreate: (payload: Omit<CrmOrder, 'id' | 'orderCode' | 'createdAt'>) => void
}

export const NewOrderModal: React.FC<NewOrderModalProps> = ({
  open,
  services,
  onClose,
  onCreate,
}) => {
  const [clientName, setClientName] = useState('')
  const [clientPhone, setClientPhone] = useState('+7 ')
  const [car, setCar] = useState('')
  const [date, setDate] = useState(getTodayIso(0))
  const [time, setTime] = useState('12:00')
  const [master, setMaster] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [comment, setComment] = useState('')

  useEffect(() => {
    if (open) {
      setDate(getTodayIso(0))
      setSelected(services[0] ? [services[0].name] : [])
    }
  }, [open, services])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (open) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const totalPrice = services
    .filter((s) => selected.includes(s.name))
    .reduce((acc, s) => acc + s.price, 0)

  const toggle = (name: string) => {
    setSelected((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!clientName.trim() || !clientPhone.trim()) return
    onCreate({
      date,
      time,
      endTime: time,
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      car: car.trim(),
      services: selected,
      totalPrice,
      status: 'Новая',
      paymentStatus: 'Не оплачено',
      master: master.trim(),
      comment: comment.trim(),
      note: '',
    })
    setClientName('')
    setClientPhone('+7 ')
    setCar('')
    setMaster('')
    setComment('')
    onClose()
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 overflow-hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 36, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.97 }}
            transition={MODAL_TRANSITION}
            className="s-float relative z-10 w-full max-w-[540px] max-h-[90dvh] rounded-t-[26px] sm:rounded-[26px] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-2 shrink-0">
              <h2 className="text-[18px] font-bold tracking-[-0.02em]">Новый заказ</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="pressable w-9 h-9 rounded-full bg-[var(--well)] hover:bg-[var(--well-hover)] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Strictly vertical-only scroll body with aligned equal-height inputs */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Имя клиента *</label>
                  <input
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Арман"
                    className="s-input h-11 px-3.5"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Телефон *</label>
                  <input
                    required
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+7 (701) ..."
                    className="s-input h-11 px-3.5 tnum"
                  />
                </div>
                <div className="space-y-1.5 min-w-0 sm:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Автомобиль</label>
                  <input
                    value={car}
                    onChange={(e) => setCar(e.target.value)}
                    placeholder="Zeekr 001 / BMW X5"
                    className="s-input h-11 px-3.5"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Дата</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="s-input h-11 px-3.5 tnum"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Время</label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="s-input h-11 px-3.5 tnum"
                  />
                </div>
              </div>

              <div className="space-y-2 min-w-0">
                <label className="block text-xs font-semibold text-[var(--muted)]">Услуги</label>
                <div className="space-y-1.5">
                  {services.map((s) => {
                    const active = selected.includes(s.name)
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggle(s.name)}
                        className={cn(
                          'w-full min-w-0 px-3.5 py-2.5 rounded-[14px] border text-left flex items-center justify-between gap-3 text-xs cursor-pointer transition-colors',
                          active
                            ? 'bg-[var(--accent-bg)] border-[var(--accent)] text-[var(--text)]'
                            : 'bg-[var(--well)] border-[var(--line)] text-[var(--muted)]',
                        )}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={cn(
                              'w-4 h-4 rounded-md border flex items-center justify-center shrink-0',
                              active ? 'bg-[var(--accent)] border-[var(--accent)] text-white' : 'border-[var(--line-2)]',
                            )}
                          >
                            {active && <Check className="w-3 h-3" strokeWidth={3} />}
                          </span>
                          <span className="truncate font-semibold">{s.name}</span>
                        </span>
                        <span className="tnum shrink-0 whitespace-nowrap font-semibold">
                          {formatMoney(s.price)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Мастер</label>
                  <input
                    value={master}
                    onChange={(e) => setMaster(e.target.value)}
                    placeholder="Тимур / Данияр"
                    className="s-input h-11 px-3.5"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[var(--muted)]">Комментарий</label>
                  <input
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Особые пожелания"
                    className="s-input h-11 px-3.5"
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div
              style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
              className="px-5 pt-3 border-t border-[var(--line)] flex items-center justify-between gap-3 shrink-0 bg-[var(--glass-3)]"
            >
              <div className="min-w-0">
                <div className="text-[11px] text-[var(--faint)]">Итого</div>
                <div className="tnum text-base font-bold whitespace-nowrap">{formatMoney(totalPrice)}</div>
              </div>
              <button
                type="submit"
                className="s-btn-primary h-11 px-6 text-sm flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" strokeWidth={2.5} />
                Создать
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  )
}
