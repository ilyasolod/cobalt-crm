'use client'

import React from 'react'
import {
  Calendar,
  Download,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Star,
  Sun,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { NavTab } from '@/types/crm'

interface FloatingDockProps {
  activeTab: NavTab
  darkMode: boolean
  syncing: boolean
  onOpenSearch: () => void
  onNewOrder: () => void
  onOpenClients: () => void
  onOpenCalendar: () => void
  onSync: () => void
  onExportCsv: () => void
  onOpenSettings: () => void
  onToggleTheme: () => void
}

export const FloatingDock: React.FC<FloatingDockProps> = ({
  activeTab,
  darkMode,
  syncing,
  onOpenSearch,
  onNewOrder,
  onOpenClients,
  onOpenCalendar,
  onSync,
  onExportCsv,
  onOpenSettings,
  onToggleTheme,
}) => {
  const desktopItems = [
    { id: 'search', label: 'Поиск (Ctrl+K)', icon: Search, onClick: onOpenSearch, active: false },
    { id: 'new', label: 'Новый заказ', icon: Plus, onClick: onNewOrder, active: false },
    { id: 'fav', label: 'Клиенты', icon: Star, onClick: onOpenClients, active: activeTab === 'clients' },
    { id: 'today', label: 'График', icon: Calendar, onClick: onOpenCalendar, active: activeTab === 'calendar' },
    { id: 'sync', label: 'Обновить', icon: RefreshCw, onClick: onSync, active: false, spin: syncing },
    { id: 'export', label: 'Экспорт CSV', icon: Download, onClick: onExportCsv, active: false },
  ]

  return (
    <>
      {/* Mobile Bottom Action Bar (strictly 5 buttons — fits cleanly down to 320px width!) */}
      <nav
        aria-label="Быстрые действия"
        style={{ bottom: 'max(10px, env(safe-area-inset-bottom))' }}
        className="s-float md:hidden fixed left-1/2 -translate-x-1/2 z-30 w-[calc(100vw-24px)] max-w-[380px] rounded-full px-2 py-1.5 flex items-center justify-around"
      >
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Поиск"
          className="pressable w-11 h-11 rounded-full flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
        >
          <Search className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onOpenCalendar}
          aria-label="График"
          className={cn(
            'pressable w-11 h-11 rounded-full flex items-center justify-center cursor-pointer',
            activeTab === 'calendar'
              ? 'text-[var(--accent-text)] bg-[var(--accent-bg)]'
              : 'text-[var(--muted)]',
          )}
        >
          <Calendar className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onNewOrder}
          aria-label="Новый заказ"
          className="s-btn-primary w-12 h-12 flex items-center justify-center cursor-pointer shrink-0"
        >
          <Plus className="w-5 h-5" strokeWidth={2.6} />
        </button>

        <button
          type="button"
          onClick={onSync}
          aria-label="Обновить данные"
          className="pressable w-11 h-11 rounded-full flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
        >
          <RefreshCw className={cn('w-5 h-5', syncing && 'animate-spin')} />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={darkMode ? 'Светлая тема' : 'Тёмная тема'}
          className="pressable w-11 h-11 rounded-full flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
        >
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </nav>

      {/* Desktop Left Vertical Floating Rail */}
      <aside
        aria-label="Быстрые действия"
        className="s-pill-bar hidden md:flex fixed z-30 left-5 top-1/2 -translate-y-1/2 flex-col items-center gap-1 p-1.5 w-[58px]"
      >
        {desktopItems.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              title={item.label}
              aria-label={item.label}
              className={cn(
                'group pressable relative w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-colors',
                item.active
                  ? 'bg-[var(--accent-bg)] text-[var(--accent-text)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--well)]',
              )}
            >
              <Icon className={cn('w-[18px] h-[18px]', item.spin && 'animate-spin')} />
              {item.active && (
                <span
                  className="absolute -left-0.5 w-1.5 h-1.5 rounded-full"
                  style={{ background: 'var(--accent)' }}
                />
              )}
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-150 absolute left-[56px] whitespace-nowrap px-2.5 py-1 rounded-[10px] text-xs font-medium bg-[var(--float)] text-[var(--text)] border border-[var(--line-2)] shadow-lg">
                {item.label}
              </span>
            </button>
          )
        })}

        <div className="w-6 h-px bg-[var(--line)] my-1" />

        <button
          type="button"
          onClick={onOpenSettings}
          title="Настройки"
          aria-label="Настройки"
          className={cn(
            'group pressable relative w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-colors',
            activeTab === 'settings'
              ? 'bg-[var(--accent-bg)] text-[var(--accent-text)]'
              : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--well)]',
          )}
        >
          <Settings className="w-[18px] h-[18px]" />
          <span className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-150 absolute left-[56px] whitespace-nowrap px-2.5 py-1 rounded-[10px] text-xs font-medium bg-[var(--float)] text-[var(--text)] border border-[var(--line-2)] shadow-lg">
            Настройки
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={darkMode ? 'Светлая тема' : 'Тёмная тема'}
          aria-label={darkMode ? 'Светлая тема' : 'Тёмная тема'}
          className="group pressable relative w-10 h-10 rounded-full flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--well)] cursor-pointer transition-colors"
        >
          {darkMode ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          <span className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-150 absolute left-[56px] whitespace-nowrap px-2.5 py-1 rounded-[10px] text-xs font-medium bg-[var(--float)] text-[var(--text)] border border-[var(--line-2)] shadow-lg">
            {darkMode ? 'Светлая тема' : 'Тёмная тема'}
          </span>
        </button>
      </aside>
    </>
  )
}
