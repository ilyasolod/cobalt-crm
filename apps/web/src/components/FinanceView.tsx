'use client'

import React, { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { AlertCircle, CheckCircle2, Clock, Receipt } from 'lucide-react'
import { EASE_OUT } from '@/lib/motion'
import { formatDateShort, formatMoney, PAYMENT_STATUSES } from '@/lib/utils'
import type { CrmOrder, PaymentStatus } from '@/types/crm'

interface FinanceViewProps {
  orders: CrmOrder[]
  onSelectOrder: (order: CrmOrder) => void
  onQuickPaymentChange: (orderId: string, paymentStatus: PaymentStatus) => void
}

export const FinanceView: React.FC<FinanceViewProps> = ({
  orders,
  onSelectOrder,
  onQuickPaymentChange,
}) => {
  const [filter, setFilter] = useState<'Все' | PaymentStatus>('Все')

  const stats = useMemo(() => {
    const active = orders.filter((o) => o.status !== 'Отменена')
    const paid = active
      .filter((o) => o.paymentStatus === 'Оплачено')
      .reduce((a, b) => a + b.totalPrice, 0)
    const prepay = active
      .filter((o) => o.paymentStatus === 'Предоплата')
      .reduce((a, b) => a + b.totalPrice, 0)
    const unpaid = active
      .filter((o) => o.paymentStatus === 'Не оплачено')
      .reduce((a, b) => a + b.totalPrice, 0)
    const unpaidCount = active.filter((o) => o.paymentStatus === 'Не оплачено').length

    const map = new Map<string, number>()
    for (const o of active) {
      const share = o.services.length ? o.totalPrice / o.services.length : 0
      for (const s of o.services) {
        const short = s.split(' ')[0]
        map.set(short, (map.get(short) || 0) + share)
      }
    }
    const bars = Array.from(map.entries())
      .map(([label, amount]) => ({ label, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 4)
    const maxBar = Math.max(1, ...bars.map((b) => b.amount))

    return { paid, prepay, unpaid, unpaidCount, active, bars, maxBar }
  }, [orders])

  const filtered = useMemo(
    () => stats.active.filter((o) => (filter === 'Все' ? true : o.paymentStatus === filter)),
    [stats.active, filter],
  )

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header + KPIs */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.03em] leading-[1.05]">
          Финансы и касса
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 xl:flex xl:items-center xl:gap-6">
          <div className="s-tile sm:bg-transparent sm:border-0 px-3.5 py-2.5 sm:p-0 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[var(--emerald-bg)] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--emerald)' }} />
            </span>
            <div className="min-w-0">
              <div className="tnum text-[18px] sm:text-[20px] font-bold leading-tight">
                {formatMoney(stats.paid)}
              </div>
              <div className="text-xs text-[var(--faint)] truncate">Оплачено в кассу</div>
            </div>
          </div>

          <div className="s-tile sm:bg-transparent sm:border-0 px-3.5 py-2.5 sm:p-0 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[var(--accent-bg)] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
            </span>
            <div className="min-w-0">
              <div className="tnum text-[18px] sm:text-[20px] font-bold leading-tight">
                {formatMoney(stats.prepay)}
              </div>
              <div className="text-xs text-[var(--faint)] truncate">Предоплата</div>
            </div>
          </div>

          <div className="s-tile sm:bg-transparent sm:border-0 px-3.5 py-2.5 sm:p-0 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[var(--rose-bg)] flex items-center justify-center shrink-0">
              <AlertCircle className="w-4 h-4" style={{ color: 'var(--rose)' }} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="tnum text-[18px] sm:text-[20px] font-bold leading-tight">
                  {formatMoney(stats.unpaid)}
                </span>
                <span
                  className="px-2 py-0.5 rounded-full text-[11px] font-bold tnum"
                  style={{ background: 'var(--rose-bg)', color: 'var(--rose)' }}
                >
                  {stats.unpaidCount} шт.
                </span>
              </div>
              <div className="text-xs text-[var(--faint)] truncate">Ожидают оплаты</div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="s-card lg:col-span-2 p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[15px] font-semibold">Денежный поток</h2>
              <p className="text-xs text-[var(--faint)]">Сравнение поступлений и начислений</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[var(--muted)] shrink-0">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--accent-soft)' }} />
                Касса
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 border-t border-dashed border-[var(--faint)]" />
                Начислено
              </span>
            </div>
          </div>

          <svg viewBox="0 0 560 185" className="w-full h-auto max-h-[200px]">
            <defs>
              <linearGradient id="blueCashArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.34" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            <path
              d="M 20 120 C 110 95, 160 72, 240 82 C 330 92, 410 42, 540 36"
              fill="none"
              stroke="var(--faint)"
              strokeWidth="2"
              strokeDasharray="5 6"
            />
            <path
              d="M 20 142 C 110 116, 160 94, 240 100 C 330 106, 410 62, 540 50 L 540 165 L 20 165 Z"
              fill="url(#blueCashArea)"
            />
            <motion.path
              d="M 20 142 C 110 116, 160 94, 240 100 C 330 106, 410 62, 540 50"
              fill="none"
              stroke="var(--accent-soft)"
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.75, ease: EASE_OUT }}
            />
          </svg>
        </div>

        <div className="s-card p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[15px] font-semibold">Выручка по услугам</h2>
            <p className="text-xs text-[var(--faint)]">Лидеры среднего чека</p>
          </div>

          <div className="h-44 flex items-end justify-between gap-2.5 sm:gap-3 pt-4">
            {stats.bars.map((b, idx) => {
              const pct = Math.max(18, Math.round((b.amount / stats.maxBar) * 100))
              const isTop = idx === 0
              return (
                <div key={b.label} className="flex-1 min-w-0 h-full flex flex-col items-center justify-end gap-2">
                  <span className="tnum text-[11px] font-semibold text-[var(--muted)]">
                    {Math.round(b.amount / 1000)}К
                  </span>
                  <div className="w-full max-w-[44px] h-full flex items-end">
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.4, delay: idx * 0.06, ease: EASE_OUT }}
                      style={{
                        height: `${pct}%`,
                        transformOrigin: 'bottom',
                        background: isTop
                          ? 'linear-gradient(180deg, #60a5fa 0%, #2563eb 100%)'
                          : 'var(--well-hover)',
                      }}
                      className="w-full rounded-full"
                    />
                  </div>
                  <span className="text-[11px] text-[var(--faint)] truncate max-w-full">
                    {b.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Payments section */}
      <div className="s-card overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[15px] font-semibold">
            <Receipt className="w-4 h-4 text-[var(--accent-text)]" />
            <span>Оплаты по заказам</span>
            <span className="tnum text-xs text-[var(--faint)]">· {filtered.length}</span>
          </div>

          <div className="overflow-x-auto no-scrollbar max-w-full">
            <div className="s-pill-bar p-1 inline-flex items-center gap-0.5 text-xs font-semibold shrink-0">
              {(['Все', ...PAYMENT_STATUSES] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className="pressable px-3 py-1 rounded-full cursor-pointer whitespace-nowrap"
                  style={{
                    background: filter === tab ? 'var(--accent)' : 'transparent',
                    color: filter === tab ? '#ffffff' : 'var(--faint)',
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-[var(--line)] md:hidden">
          {filtered.map((o) => {
            const dotColor =
              o.paymentStatus === 'Оплачено'
                ? 'var(--emerald)'
                : o.paymentStatus === 'Предоплата'
                  ? 'var(--accent-soft)'
                  : 'var(--rose)'
            return (
              <div
                key={o.id}
                onClick={() => onSelectOrder(o)}
                className="p-4 space-y-2.5 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="tnum text-xs font-bold text-[var(--accent-text)]">{o.orderCode}</span>
                  <span className="tnum text-sm font-bold">{formatMoney(o.totalPrice)}</span>
                </div>
                <div className="text-sm font-semibold truncate">{o.clientName}</div>
                <div className="text-xs text-[var(--faint)] truncate">
                  {o.car} · {formatDateShort(o.date)}
                </div>
                <div className="pt-1" onClick={(e) => e.stopPropagation()}>
                  <div className="relative inline-flex items-center">
                    <span
                      className="w-2 h-2 rounded-full absolute left-3 pointer-events-none"
                      style={{ background: dotColor }}
                    />
                    <select
                      value={o.paymentStatus}
                      onChange={(e) =>
                        onQuickPaymentChange(o.id, e.target.value as PaymentStatus)
                      }
                      className="appearance-none pl-7 pr-6 h-8 rounded-full text-xs font-semibold bg-[var(--well)] border border-[var(--line)] cursor-pointer focus:outline-none"
                    >
                      {PAYMENT_STATUSES.map((ps) => (
                        <option key={ps} value={ps} style={{ background: '#0f172a', color: '#f1f5f9' }}>
                          {ps}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[var(--line)] text-xs text-[var(--faint)]">
                <th className="py-3.5 pl-6 pr-3">Заказ</th>
                <th className="py-3.5 px-3">Клиент и авто</th>
                <th className="py-3.5 px-3">Дата</th>
                <th className="py-3.5 px-3 text-right">Сумма</th>
                <th className="py-3.5 pl-3 pr-6 text-right">Статус оплаты</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)] text-[13.5px]">
              {filtered.map((o) => {
                const dotColor =
                  o.paymentStatus === 'Оплачено'
                    ? 'var(--emerald)'
                    : o.paymentStatus === 'Предоплата'
                      ? 'var(--accent-soft)'
                      : 'var(--rose)'
                return (
                  <tr
                    key={o.id}
                    onClick={() => onSelectOrder(o)}
                    className="hover:bg-[var(--well)] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 pl-6 pr-3 tnum font-bold text-[var(--accent-text)]">
                      {o.orderCode}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold">{o.clientName}</div>
                      <div className="text-xs text-[var(--faint)]">{o.car}</div>
                    </td>
                    <td className="py-3.5 px-3 tnum text-xs text-[var(--muted)]">
                      {formatDateShort(o.date)}
                    </td>
                    <td className="py-3.5 px-3 text-right tnum font-bold">
                      {formatMoney(o.totalPrice)}
                    </td>
                    <td
                      className="py-3.5 pl-3 pr-6 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="relative inline-flex items-center">
                        <span
                          className="w-2 h-2 rounded-full absolute left-3 pointer-events-none"
                          style={{ background: dotColor }}
                        />
                        <select
                          value={o.paymentStatus}
                          onChange={(e) =>
                            onQuickPaymentChange(o.id, e.target.value as PaymentStatus)
                          }
                          className="appearance-none pl-7 pr-6 py-1.5 rounded-full text-xs font-semibold bg-[var(--well)] border border-[var(--line)] cursor-pointer focus:outline-none"
                        >
                          {PAYMENT_STATUSES.map((ps) => (
                            <option key={ps} value={ps} style={{ background: '#0f172a', color: '#f1f5f9' }}>
                              {ps}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
