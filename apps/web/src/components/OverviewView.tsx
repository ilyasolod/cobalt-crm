'use client'

import React, { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { ArrowUpRight, Car, Flame, Target, TrendingUp, Trophy } from 'lucide-react'
import { EASE_OUT } from '@/lib/motion'
import {
  formatDateShort,
  formatMoney,
  formatMoneyCompact,
  getAvatarColors,
  getInitials,
  STATUS_DOT_COLOR,
} from '@/lib/utils'
import type { CrmOrder, OrderStatus } from '@/types/crm'

interface OverviewViewProps {
  orders: CrmOrder[]
  monthlyGoal: number
  onSelectOrder: (order: CrmOrder) => void
  onGoOrders: () => void
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  orders,
  monthlyGoal,
  onSelectOrder,
  onGoOrders,
}) => {
  const [range, setRange] = useState<'6d' | '30d'>('6d')
  const goal = Math.max(100_000, monthlyGoal || 1_500_000)

  const stats = useMemo(() => {
    const active = orders.filter((o) => o.status !== 'Отменена')
    const won = orders.filter((o) => o.status === 'Выдана' || o.status === 'Готова')
    const inPipeline = orders.filter(
      (o) => o.status === 'Новая' || o.status === 'Подтверждена' || o.status === 'В работе',
    )
    const wonSum = won.reduce((a, b) => a + (b.totalPrice || 0), 0)
    const pipelineSum = inPipeline.reduce((a, b) => a + (b.totalPrice || 0), 0)
    const totalSum = active.reduce((a, b) => a + (b.totalPrice || 0), 0)
    const winRate = active.length ? Math.round((won.length / active.length) * 100) : 0
    const goalPct = Math.min(100, Math.round((totalSum / goal) * 100))

    const stages: { status: OrderStatus; color: string; count: number; amount: number }[] = (
      [
        { status: 'Новая', color: 'var(--cyan)' },
        { status: 'Подтверждена', color: 'var(--accent)' },
        { status: 'В работе', color: 'var(--amber)' },
        { status: 'Готова', color: 'var(--emerald)' },
      ] as const
    ).map((st) => {
      const list = orders.filter((o) => o.status === st.status)
      return {
        ...st,
        count: list.length,
        amount: list.reduce((a, b) => a + (b.totalPrice || 0), 0),
      }
    })
    const stageTotal = Math.max(1, stages.reduce((a, s) => a + s.amount, 0))

    const points =
      range === '6d'
        ? [
            { label: 'Пн', val: 145000 },
            { label: 'Вт', val: 210000 },
            { label: 'Ср', val: 185000 },
            { label: 'Чт', val: 315000 },
            { label: 'Пт', val: 290000 },
            { label: 'Сб', val: Math.max(365000, Math.round(totalSum * 0.42)) },
          ]
        : [
            { label: 'Н1', val: 295000 },
            { label: 'Н2', val: 420000 },
            { label: 'Н3', val: 380000 },
            { label: 'Н4', val: Math.max(510000, Math.round(totalSum * 0.65)) },
          ]

    const hotOrders = [...active]
      .filter((o) => o.status !== 'Выдана')
      .sort((a, b) => b.totalPrice - a.totalPrice)
      .slice(0, 4)

    return { wonSum, pipelineSum, totalSum, winRate, goalPct, stages, stageTotal, points, hotOrders }
  }, [orders, range, goal])

  const chartW = 540
  const chartH = 165
  const padX = 22
  const maxVal = Math.max(...stats.points.map((p) => p.val), 1)
  const coords = stats.points.map((p, i) => ({
    x: padX + (i * (chartW - padX * 2)) / Math.max(1, stats.points.length - 1),
    y: chartH - 22 - (p.val / maxVal) * (chartH - 46),
    label: p.label,
  }))
  const linePath = coords.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`
    const prev = coords[i - 1]
    const cx = (prev.x + pt.x) / 2
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`
  }, '')
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${chartH - 12} L ${coords[0].x} ${chartH - 12} Z`

  const ringR = 54
  const ringC = 2 * Math.PI * ringR
  const ringDash = ringC * (1 - stats.goalPct / 100)

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header & Responsive KPI Strip */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.03em] leading-[1.05]">
          Обзор студии
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 xl:flex xl:items-center xl:gap-6">
          <div className="s-tile sm:bg-transparent sm:border-0 px-3.5 py-2.5 sm:p-0 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[var(--accent-bg)] border border-[var(--line-2)] flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="tnum text-[18px] sm:text-[20px] font-bold leading-tight">
                  {formatMoney(stats.wonSum)}
                </span>
                <span
                  className="px-2 py-0.5 rounded-full text-[11px] font-bold"
                  style={{ background: 'var(--emerald-bg)', color: 'var(--emerald)' }}
                >
                  +14%
                </span>
              </div>
              <div className="text-xs text-[var(--faint)] truncate">Выполнено заказов</div>
            </div>
          </div>

          <div className="s-tile sm:bg-transparent sm:border-0 px-3.5 py-2.5 sm:p-0 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[var(--glass-2)] border border-[var(--line)] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4 text-[var(--cyan)]" />
            </span>
            <div className="min-w-0">
              <div className="tnum text-[18px] sm:text-[20px] font-bold leading-tight">
                {formatMoney(stats.pipelineSum)}
              </div>
              <div className="text-xs text-[var(--faint)] truncate">В активной воронке</div>
            </div>
          </div>

          <div className="s-tile sm:bg-transparent sm:border-0 px-3.5 py-2.5 sm:p-0 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[var(--glass-2)] border border-[var(--line)] flex items-center justify-center shrink-0">
              <Target className="w-4 h-4 text-[var(--indigo)]" />
            </span>
            <div className="min-w-0">
              <div className="tnum text-[18px] sm:text-[20px] font-bold leading-tight">{stats.winRate}%</div>
              <div className="text-xs text-[var(--faint)] truncate">Доходимость в выдачу</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bento Row 1: Revenue Area Chart + Monthly Quota Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          className="s-card lg:col-span-2 p-4 sm:p-6 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold">Динамика выручки</h2>
              <p className="text-xs text-[var(--faint)] truncate">
                План в неделю: {formatMoney(350000)}
              </p>
            </div>
            <div className="s-pill-bar p-1 inline-flex items-center gap-0.5 text-xs font-semibold shrink-0">
              {(['6d', '30d'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className="pressable px-3 py-1 rounded-full cursor-pointer transition-colors"
                  style={{
                    background: range === r ? 'var(--accent)' : 'transparent',
                    color: range === r ? 'var(--on-accent)' : 'var(--faint)',
                  }}
                >
                  {r === '6d' ? '6Д' : '30Д'}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full overflow-hidden">
            <svg viewBox={`0 0 ${chartW} ${chartH + 14}`} className="w-full h-auto max-h-[210px]">
              <defs>
                <linearGradient id="electricBlueArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <line
                x1="16"
                y1="52"
                x2={chartW - 16}
                y2="52"
                stroke="var(--line-2)"
                strokeDasharray="4 6"
                strokeWidth="1"
              />
              <path d={areaPath} fill="url(#electricBlueArea)" />
              <motion.path
                d={linePath}
                fill="none"
                stroke="var(--accent-soft)"
                strokeWidth="3"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, ease: EASE_OUT }}
              />
              {coords.map((pt) => (
                <g key={pt.label}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4.5"
                    fill="var(--bg)"
                    stroke="var(--accent-soft)"
                    strokeWidth="2.5"
                  />
                  <text
                    x={pt.x}
                    y={chartH + 6}
                    textAnchor="middle"
                    fill="var(--faint)"
                    fontSize="12"
                    fontWeight="600"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </motion.div>

        {/* Electric-Blue Tinted Quota Ring */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.04, ease: EASE_OUT }}
          className="s-card p-5 sm:p-6 flex flex-col items-center justify-between text-center"
          style={{
            background: 'linear-gradient(155deg, rgba(37,99,235,0.2) 0%, var(--glass) 64%)',
          }}
        >
          <div className="w-full flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold">План месяца</h2>
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tnum"
              style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              {formatMoneyCompact(goal)}
            </span>
          </div>

          <div className="relative my-3 flex items-center justify-center">
            <svg width="144" height="144" className="-rotate-90">
              <circle cx="72" cy="72" r={ringR} fill="none" stroke="var(--well)" strokeWidth="12" />
              <motion.circle
                cx="72"
                cy="72"
                r={ringR}
                fill="none"
                stroke="var(--accent-soft)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={ringC}
                initial={{ strokeDashoffset: ringC }}
                animate={{ strokeDashoffset: ringDash }}
                transition={{ duration: 0.8, ease: EASE_OUT }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="tnum text-[32px] font-bold tracking-[-0.03em] leading-none">
                {stats.goalPct}%
              </span>
              <span className="text-[11px] text-[var(--faint)] mt-1">выполнено</span>
            </div>
          </div>

          <div className="w-full s-tile px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="text-[var(--muted)]">Объём заказов</span>
            <span className="tnum font-bold">{formatMoney(stats.totalSum)}</span>
          </div>
        </motion.div>
      </div>

      {/* Bento Row 2: Stage Mix + Hot Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="s-card p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-[15px] font-semibold">Воронка по статусам</h2>
            <p className="text-xs text-[var(--faint)]">Распределение активных боксов</p>
          </div>

          <div className="h-3.5 flex gap-1.5 w-full">
            {stats.stages.map((s) => {
              const pct = Math.max(8, Math.round((s.amount / stats.stageTotal) * 100))
              return (
                <div
                  key={s.status}
                  style={{ width: `${pct}%`, background: s.color }}
                  className="h-full rounded-full transition-all duration-500"
                  title={`${s.status}: ${formatMoney(s.amount)}`}
                />
              )
            })}
          </div>

          <div className="space-y-2">
            {stats.stages.map((s) => (
              <div
                key={s.status}
                className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[var(--line)] last:border-0"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                  <span className="font-semibold truncate">{s.status}</span>
                  <span className="tnum text-[var(--faint)] shrink-0">{s.count}</span>
                </div>
                <span className="tnum font-bold shrink-0">{formatMoney(s.amount)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="s-card lg:col-span-2 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Flame className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-soft)' }} />
              <h2 className="text-[15px] font-semibold truncate">Крупные заказы в работе</h2>
            </div>
            <button
              type="button"
              onClick={onGoOrders}
              className="pressable text-xs font-semibold flex items-center gap-1 cursor-pointer hover:opacity-80 shrink-0"
              style={{ color: 'var(--accent-text)' }}
            >
              Все заказы
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {stats.hotOrders.map((order) => {
              const av = getAvatarColors(order.clientName)
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onSelectOrder(order)}
                  className="pressable s-tile p-3.5 sm:p-4 text-left hover:border-[var(--line-2)] space-y-2.5 cursor-pointer w-full"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--well)]">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ background: STATUS_DOT_COLOR[order.status] }}
                      />
                      {order.status}
                    </span>
                    <span className="tnum text-[11px] text-[var(--faint)]">
                      {formatDateShort(order.date)} · {order.time}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="text-[14.5px] font-bold flex items-center gap-1.5 min-w-0">
                      <Car className="w-4 h-4 text-[var(--faint)] shrink-0" />
                      <span className="truncate">{order.car || 'Авто'}</span>
                    </div>
                    <div className="text-xs text-[var(--muted)] truncate mt-0.5">
                      {order.services.join(', ')}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0"
                        style={{ background: av.bg, color: av.text }}
                      >
                        {getInitials(order.clientName)}
                      </span>
                      <span className="text-xs text-[var(--muted)] truncate">{order.clientName}</span>
                    </div>
                    <span className="tnum text-[13.5px] font-bold shrink-0">
                      {formatMoney(order.totalPrice)}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
