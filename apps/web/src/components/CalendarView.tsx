'use client'

import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Ban, ChevronLeft, ChevronRight, Clock, Plus, Trash2 } from 'lucide-react'
import { ROW_TRANSITION } from '@/lib/motion'
import { cn, formatDateShort, formatMoney, getTodayIso, STATUS_DOT_COLOR } from '@/lib/utils'
import type { CrmBlock, CrmOrder, CrmSettings } from '@/types/crm'

interface CalendarViewProps {
  orders: CrmOrder[]
  blocks: CrmBlock[]
  settings: CrmSettings
  onSelectOrder: (order: CrmOrder) => void
  onAddBlock: (block: Omit<CrmBlock, 'id'>) => void
  onDeleteBlock: (block: CrmBlock) => void
  onNewOrder: () => void
}

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const MONTHS_RU = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]

export const CalendarView: React.FC<CalendarViewProps> = ({
  orders,
  blocks,
  settings,
  onSelectOrder,
  onAddBlock,
  onDeleteBlock,
  onNewOrder,
}) => {
  const todayIso = getTodayIso(0)
  const [selectedDate, setSelectedDate] = useState(todayIso)
  const [viewMonth, setViewMonth] = useState(() => {
    const [y, m] = todayIso.split('-').map(Number)
    return { year: y, month: m - 1 }
  })

  const [blockDate, setBlockDate] = useState(getTodayIso(1))
  const [blockStart, setBlockStart] = useState('')
  const [blockEnd, setBlockEnd] = useState('')
  const [blockReason, setBlockReason] = useState('')

  const calendarDays = useMemo(() => {
    const first = new Date(viewMonth.year, viewMonth.month, 1)
    const startOffset = (first.getDay() + 6) % 7
    const daysInMonth = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate()
    const cells: { iso: string; day: number; inMonth: boolean }[] = []

    const prevMonthEnd = new Date(viewMonth.year, viewMonth.month, 0).getDate()
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = new Date(viewMonth.year, viewMonth.month - 1, prevMonthEnd - i)
      cells.push({
        iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
        day: prevMonthEnd - i,
        inMonth: false,
      })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        day: d,
        inMonth: true,
      })
    }
    while (cells.length % 7 !== 0) {
      const extra = cells.length - startOffset - daysInMonth + 1
      const d = new Date(viewMonth.year, viewMonth.month + 1, extra)
      cells.push({
        iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
        day: extra,
        inMonth: false,
      })
    }
    return cells
  }, [viewMonth])

  const ordersByDate = useMemo(() => {
    const map = new Map<string, CrmOrder[]>()
    for (const o of orders) {
      if (o.status === 'Отменена') continue
      const arr = map.get(o.date) || []
      arr.push(o)
      map.set(o.date, arr)
    }
    return map
  }, [orders])

  const selectedDayOrders = ordersByDate.get(selectedDate) || []

  const shiftMonth = (delta: number) => {
    setViewMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
  }

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault()
    if (!blockDate) return
    onAddBlock({
      date: blockDate,
      startTime: blockStart,
      endTime: blockEnd,
      reason: blockReason.trim() || 'Блокировка бокса',
    })
    setBlockStart('')
    setBlockEnd('')
    setBlockReason('')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.03em] leading-[1.05]">
            График и боксы
          </h1>
          <div className="flex items-center gap-2 text-xs text-[var(--faint)] mt-1">
            <Clock className="w-3.5 h-3.5" />
            <span className="tnum">
              {settings.boxesCount} бокса · {settings.openTime}–{settings.closeTime}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onNewOrder}
          className="s-btn-primary h-10 px-5 text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" strokeWidth={2.6} />
          Записать авто
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Monthly Calendar Grid — compact dot tiles on mobile (< sm), rich pills on sm+ */}
        <div className="s-card xl:col-span-2 p-3 sm:p-5 space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Предыдущий месяц"
                className="pressable w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--well)] hover:bg-[var(--well-hover)] flex items-center justify-center cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h2 className="text-[14px] sm:text-[16px] font-bold text-center min-w-[120px] sm:min-w-[155px] truncate">
                {MONTHS_RU[viewMonth.month]} {viewMonth.year}
              </h2>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Следующий месяц"
                className="pressable w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--well)] hover:bg-[var(--well-hover)] flex items-center justify-center cursor-pointer shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedDate(todayIso)
                const [y, m] = todayIso.split('-').map(Number)
                setViewMonth({ year: y, month: m - 1 })
              }}
              className="s-btn-ghost px-3 h-8 sm:h-9 text-xs font-semibold cursor-pointer shrink-0"
            >
              Сегодня
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[10.5px] sm:text-[11px] font-semibold text-[var(--faint)] uppercase">
            {WEEKDAYS.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {calendarDays.map((cell) => {
              const dayOrders = ordersByDate.get(cell.iso) || []
              const isToday = cell.iso === todayIso
              const isSelected = cell.iso === selectedDate
              const hasBlock = blocks.some((b) => b.date === cell.iso)

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso)}
                  className={cn(
                    'pressable relative aspect-square sm:aspect-auto sm:min-h-[86px] p-1 sm:p-2 rounded-[12px] sm:rounded-[14px] border flex flex-col items-center sm:items-stretch justify-between cursor-pointer transition-all min-w-0',
                    !cell.inMonth && 'opacity-35',
                  )}
                  style={{
                    background: isToday
                      ? 'var(--accent)'
                      : isSelected
                        ? 'var(--well-hover)'
                        : 'var(--glass-2)',
                    color: isToday ? 'var(--on-accent)' : 'var(--text)',
                    borderColor: isSelected ? 'var(--accent-soft)' : 'var(--line)',
                  }}
                >
                  <div className="flex items-center justify-center sm:justify-between w-full">
                    <span className="tnum text-[12px] font-bold leading-none">{cell.day}</span>
                    {hasBlock && (
                      <span
                        className="hidden sm:block w-2 h-2 rounded-full shrink-0"
                        style={{ background: 'var(--rose)' }}
                        title="Есть блокировка"
                      />
                    )}
                  </div>

                  {/* Mobile: crisp dot indicators only — NEVER overflows 360px screen! */}
                  <div className="flex sm:hidden items-center justify-center gap-0.5 pb-0.5">
                    {dayOrders.slice(0, 3).map((o) => (
                      <span
                        key={o.id}
                        className="w-1.5 h-1.5 rounded-full"
                        style={{
                          background: isToday ? '#ffffff' : STATUS_DOT_COLOR[o.status],
                        }}
                      />
                    ))}
                    {hasBlock && (
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ background: 'var(--rose)' }}
                      />
                    )}
                  </div>

                  {/* Desktop/Tablet: rich time + car pills */}
                  <div className="hidden sm:block space-y-1 w-full min-w-0">
                    {dayOrders.slice(0, 2).map((o) => (
                      <div
                        key={o.id}
                        className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold truncate flex items-center gap-1"
                        style={{
                          background: isToday ? 'rgba(255,255,255,0.22)' : 'var(--well)',
                        }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ background: isToday ? '#ffffff' : STATUS_DOT_COLOR[o.status] }}
                        />
                        <span className="truncate">{o.time} {o.car.split(' ')[0]}</span>
                      </div>
                    ))}
                    {dayOrders.length > 2 && (
                      <div className="text-[10px] font-semibold opacity-80 pl-1">
                        +{dayOrders.length - 2} ещё
                      </div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Right Panel: Selected Day Orders + Blocks */}
        <div className="space-y-4">
          <div className="s-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-bold">
                {selectedDate === todayIso ? 'Сегодня' : formatDateShort(selectedDate)}
              </h3>
              <span className="tnum text-xs text-[var(--faint)]">
                {selectedDayOrders.length} записей
              </span>
            </div>

            <div className="space-y-2 max-h-[290px] overflow-y-auto pr-0.5">
              {selectedDayOrders.length === 0 ? (
                <div className="s-tile py-7 text-center text-xs text-[var(--faint)]">
                  Все {settings.boxesCount} бокса свободны
                </div>
              ) : (
                selectedDayOrders.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onSelectOrder(o)}
                    className="pressable s-tile w-full p-3 text-left hover:border-[var(--line-2)] flex items-center justify-between gap-2.5 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ background: STATUS_DOT_COLOR[o.status] }}
                        />
                        <span className="tnum text-xs font-bold shrink-0">{o.time}</span>
                        <span className="text-xs font-semibold truncate">{o.car}</span>
                      </div>
                      <div className="text-[11px] text-[var(--faint)] truncate mt-0.5">
                        {o.clientName} · {o.services[0]}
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

          <div className="s-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[14px] font-bold">
                <Ban className="w-4 h-4" style={{ color: 'var(--rose)' }} />
                Блокировки боксов
              </div>
              <span
                className="tnum px-2 py-0.5 rounded-full text-[11px] font-bold"
                style={{ background: 'var(--rose-bg)', color: 'var(--rose)' }}
              >
                {blocks.length}
              </span>
            </div>

            <form onSubmit={handleAddBlock} className="space-y-2.5 overflow-x-hidden">
              <div className="min-w-0">
                <input
                  type="date"
                  required
                  value={blockDate}
                  onChange={(e) => setBlockDate(e.target.value)}
                  className="s-input h-10 px-3 tnum"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="min-w-0">
                  <input
                    type="time"
                    value={blockStart}
                    onChange={(e) => setBlockStart(e.target.value)}
                    className="s-input h-10 px-3 tnum"
                  />
                </div>
                <div className="min-w-0">
                  <input
                    type="time"
                    value={blockEnd}
                    onChange={(e) => setBlockEnd(e.target.value)}
                    className="s-input h-10 px-3 tnum"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <input
                  type="text"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="Причина (например: Выходной)"
                  className="s-input h-10 px-3"
                />
              </div>
              <button
                type="submit"
                className="s-btn-ghost w-full h-10 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Закрыть слот
              </button>
            </form>

            <div className="space-y-1.5 pt-1">
              <AnimatePresence initial={false} mode="popLayout">
                {blocks.map((blk) => (
                  <motion.div
                    key={blk.id}
                    layout="position"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={ROW_TRANSITION}
                    className="s-tile px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold tnum">
                        {formatDateShort(blk.date)} ·{' '}
                        {blk.startTime ? `${blk.startTime}–${blk.endTime || settings.closeTime}` : 'Весь день'}
                      </div>
                      <div className="text-[11px] text-[var(--faint)] truncate">{blk.reason}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteBlock(blk)}
                      aria-label="Удалить блокировку"
                      className="pressable p-1.5 rounded-full hover:bg-[var(--rose-bg)] text-[var(--faint)] hover:text-[var(--rose)] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
