'use client'

import React, { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Clock, Edit3, Plus, Save, Trash2, Wrench, X } from 'lucide-react'
import { ROW_TRANSITION } from '@/lib/motion'
import { formatMoney } from '@/lib/utils'
import type { CrmService } from '@/types/crm'

interface ServicesViewProps {
  services: CrmService[]
  onSaveService: (service: Partial<CrmService> & { name: string }) => void
  onDeleteService: (id: string) => void
}

export const ServicesView: React.FC<ServicesViewProps> = ({
  services,
  onSaveService,
  onDeleteService,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [price, setPrice] = useState(35000)
  const [durationMin, setDurationMin] = useState(120)
  const [description, setDescription] = useState('')
  const [active, setActive] = useState(true)

  const startEdit = (srv: CrmService) => {
    setEditingId(srv.id)
    setName(srv.name)
    setPrice(srv.price)
    setDurationMin(srv.durationMin)
    setDescription(srv.description)
    setActive(srv.active)
  }

  const resetForm = () => {
    setEditingId(null)
    setName('')
    setPrice(35000)
    setDurationMin(120)
    setDescription('')
    setActive(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSaveService({
      id: editingId || undefined,
      name: name.trim(),
      price: Number(price) || 0,
      durationMin: Number(durationMin) || 60,
      description: description.trim(),
      active,
    })
    resetForm()
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.03em] leading-[1.05]">
          Прайс-лист услуг
        </h1>
        <p className="text-xs text-[var(--faint)] mt-1">
          {services.length} позиций · синхронизируются с PostgreSQL
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        <div className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 order-2 xl:order-1">
          <AnimatePresence initial={false} mode="popLayout">
            {services.map((srv) => (
              <motion.div
                key={srv.id}
                layout="position"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={ROW_TRANSITION}
                className="s-card p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-[10px] bg-[var(--accent-bg)] flex items-center justify-center shrink-0">
                        <Wrench className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
                      </span>
                      <h3 className="text-[14.5px] font-bold leading-snug break-words min-w-0">
                        {srv.name}
                      </h3>
                    </div>
                    <span
                      className="px-2 py-0.5 rounded-full text-[10.5px] font-bold shrink-0"
                      style={{
                        background: srv.active ? 'var(--emerald-bg)' : 'var(--well)',
                        color: srv.active ? 'var(--emerald)' : 'var(--faint)',
                      }}
                    >
                      {srv.active ? 'Активна' : 'Скрыта'}
                    </span>
                  </div>
                  {srv.description && (
                    <p className="text-xs text-[var(--muted)] leading-relaxed break-words">
                      {srv.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--line)]">
                  <div className="min-w-0">
                    <div className="tnum text-[15px] font-bold">{formatMoney(srv.price)}</div>
                    <div className="text-[11px] text-[var(--faint)] flex items-center gap-1 tnum">
                      <Clock className="w-3 h-3" />
                      {srv.durationMin} мин
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(srv)}
                      aria-label="Редактировать"
                      className="pressable w-8 h-8 rounded-full bg-[var(--well)] hover:bg-[var(--well-hover)] flex items-center justify-center cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteService(srv.id)}
                      aria-label="Удалить"
                      className="pressable w-8 h-8 rounded-full bg-[var(--well)] hover:bg-[var(--rose-bg)] text-[var(--faint)] hover:text-[var(--rose)] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <form onSubmit={handleSubmit} className="s-card p-5 space-y-3.5 order-1 xl:order-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold">
              {editingId ? 'Редактирование услуги' : 'Новая услуга'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                aria-label="Отменить"
                className="w-7 h-7 rounded-full bg-[var(--well)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[var(--muted)]">Название</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Полировка кузова"
              className="s-input w-full h-10 px-3"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--muted)]">Цена (₸)</label>
              <input
                type="number"
                min={0}
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="s-input w-full h-10 px-3 tnum"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--muted)]">Длит. (мин)</label>
              <input
                type="number"
                min={15}
                required
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="s-input w-full h-10 px-3 tnum"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[var(--muted)]">Описание</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Что входит в услугу..."
              className="s-input w-full p-3 resize-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="w-4 h-4 accent-[#3b82f6]"
            />
            Показывать в активном прайсе
          </label>

          <button
            type="submit"
            className="s-btn-primary w-full h-10 text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {editingId ? 'Сохранить изменения' : 'Добавить услугу'}
          </button>
        </form>
      </div>
    </div>
  )
}
