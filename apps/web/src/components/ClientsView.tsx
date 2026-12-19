'use client'

import React, { useMemo, useState } from 'react'
import { Car, LayoutGrid, List, MessageCircle, Phone, Search, Star, Users } from 'lucide-react'
import {
  buildWhatsappUrl,
  cn,
  deriveClients,
  formatDateShort,
  formatMoney,
  formatPhone,
  getAvatarColors,
  getInitials,
} from '@/lib/utils'
import type { CrmOrder } from '@/types/crm'

interface ClientsViewProps {
  orders: CrmOrder[]
  onSelectOrder: (order: CrmOrder) => void
}

export const ClientsView: React.FC<ClientsViewProps> = ({ orders, onSelectOrder }) => {
  const [query, setQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  const [onlyFavs, setOnlyFavs] = useState(false)
  const [favs, setFavs] = useState<string[]>(() => {
    if (typeof window === 'undefined') return []
    try {
      return JSON.parse(localStorage.getItem('cobalt_crm_favs') || '[]')
    } catch {
      return []
    }
  })

  const toggleFav = (key: string) => {
    setFavs((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
      localStorage.setItem('cobalt_crm_favs', JSON.stringify(next))
      return next
    })
  }

  const allClients = useMemo(() => deriveClients(orders), [orders])
  const totalLtv = useMemo(() => allClients.reduce((acc, c) => acc + c.totalSpent, 0), [allClients])

  const clients = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allClients
      .filter((c) => (onlyFavs ? favs.includes(c.phone || c.name) : true))
      .filter((c) => {
        if (!q) return true
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.cars.join(' ').toLowerCase().includes(q)
        )
      })
  }, [allClients, onlyFavs, favs, query])

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.03em] leading-[1.05]">
            Клиенты
          </h1>
          <p className="text-xs text-[var(--faint)] mt-1">
            {allClients.length} клиентов · LTV {formatMoney(totalLtv)}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setOnlyFavs((v) => !v)}
            className={cn(
              'pressable h-10 px-3.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 cursor-pointer',
              onlyFavs
                ? 'bg-[var(--accent)] text-white border-transparent'
                : 'bg-[var(--glass-2)] border-[var(--line)] text-[var(--muted)]',
            )}
          >
            <Star className="w-3.5 h-3.5" fill={onlyFavs ? 'currentColor' : 'none'} />
            VIP
          </button>

          <div className="hidden sm:inline-flex s-pill-bar p-1 items-center gap-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={cn(
                'pressable px-3 h-8 rounded-full flex items-center gap-1.5 cursor-pointer',
                viewMode === 'grid' ? 'bg-[var(--accent)] text-white' : 'text-[var(--muted)]',
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Карточки
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={cn(
                'pressable px-3 h-8 rounded-full flex items-center gap-1.5 cursor-pointer',
                viewMode === 'table' ? 'bg-[var(--accent)] text-white' : 'text-[var(--muted)]',
              )}
            >
              <List className="w-3.5 h-3.5" />
              Таблица
            </button>
          </div>
        </div>
      </div>

      <div className="s-card p-3 sm:p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--faint)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по имени, телефону или авто..."
            className="s-input w-full h-10 pl-10 pr-3.5"
          />
        </div>
      </div>

      {clients.length === 0 ? (
        <div className="s-card p-12 text-center space-y-2">
          <Users className="w-8 h-8 mx-auto text-[var(--faint)]" />
          <div className="text-sm font-semibold">Клиенты не найдены</div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {clients.map((c) => {
            const key = c.phone || c.name
            const isFav = favs.includes(key)
            const av = getAvatarColors(c.name)
            return (
              <div key={key} className="s-card p-4 sm:p-5 space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-11 h-11 rounded-full text-sm font-bold flex items-center justify-center shrink-0"
                      style={{ background: av.bg, color: av.text }}
                    >
                      {getInitials(c.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[15px] font-bold truncate">{c.name}</div>
                      <div className="text-xs text-[var(--faint)] tnum truncate">
                        {formatPhone(c.phone)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFav(key)}
                    aria-label="В избранное"
                    className="pressable w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--well)] cursor-pointer shrink-0"
                  >
                    <Star
                      className="w-4 h-4"
                      style={{ color: isFav ? 'var(--amber)' : 'var(--faint)' }}
                      fill={isFav ? 'var(--amber)' : 'none'}
                    />
                  </button>
                </div>

                {c.cars.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {c.cars.map((car) => (
                      <span
                        key={car}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--well)] text-[var(--muted)] max-w-full"
                      >
                        <Car className="w-3 h-3 shrink-0" />
                        <span className="truncate">{car}</span>
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--line)] text-center">
                  <div className="s-tile py-2 px-1">
                    <div className="tnum text-sm font-bold">{c.ordersCount}</div>
                    <div className="text-[10.5px] text-[var(--faint)]">Визиты</div>
                  </div>
                  <div className="s-tile py-2 px-1">
                    <div className="tnum text-xs sm:text-sm font-bold truncate">
                      {formatMoney(c.totalSpent)}
                    </div>
                    <div className="text-[10.5px] text-[var(--faint)]">LTV</div>
                  </div>
                  <div className="s-tile py-2 px-1">
                    <div className="tnum text-xs sm:text-sm font-bold">
                      {formatDateShort(c.lastVisitDate)}
                    </div>
                    <div className="text-[10.5px] text-[var(--faint)]">Последний</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectOrder(c.orders[0])}
                    className="s-btn-ghost flex-1 h-9 text-xs font-semibold cursor-pointer"
                  >
                    Последний заказ
                  </button>
                  <a
                    href={buildWhatsappUrl(c.phone, `Здравствуйте, ${c.name}!`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="pressable w-9 h-9 rounded-full bg-[var(--emerald-bg)] text-[var(--emerald)] flex items-center justify-center shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                  <a
                    href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}
                    aria-label="Позвонить"
                    className="pressable w-9 h-9 rounded-full bg-[var(--accent-bg)] text-[var(--accent-text)] flex items-center justify-center shrink-0"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="s-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs text-[var(--faint)]">
                  <th className="py-3.5 pl-5 pr-3">Клиент</th>
                  <th className="py-3.5 px-3">Телефон</th>
                  <th className="py-3.5 px-3">Автомобили</th>
                  <th className="py-3.5 px-3 text-center">Визитов</th>
                  <th className="py-3.5 px-3 text-right">LTV</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Связь</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] text-[13.5px]">
                {clients.map((c) => (
                  <tr
                    key={c.phone || c.name}
                    onClick={() => onSelectOrder(c.orders[0])}
                    className="hover:bg-[var(--well)] cursor-pointer transition-colors"
                  >
                    <td className="py-3 pl-5 pr-3 font-semibold">{c.name}</td>
                    <td className="py-3 px-3 tnum text-xs text-[var(--muted)]">{formatPhone(c.phone)}</td>
                    <td className="py-3 px-3 text-xs text-[var(--muted)] max-w-[200px] truncate">
                      {c.cars.join(', ') || '—'}
                    </td>
                    <td className="py-3 px-3 text-center tnum font-semibold">{c.ordersCount}</td>
                    <td className="py-3 px-3 text-right tnum font-bold">{formatMoney(c.totalSpent)}</td>
                    <td
                      className="py-3 pl-3 pr-5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <a
                        href={buildWhatsappUrl(c.phone, `Здравствуйте, ${c.name}!`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-8 h-8 rounded-full bg-[var(--emerald-bg)] text-[var(--emerald)] items-center justify-center"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
