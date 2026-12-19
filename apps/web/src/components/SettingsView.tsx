'use client'

import React, { useEffect, useState } from 'react'
import {
  Database,
  Download,
  LogOut,
  Moon,
  Save,
  ShieldCheck,
  Sun,
} from 'lucide-react'
import { cn, exportOrdersToCsv, getAvatarColors, getInitials } from '@/lib/utils'
import type { AuthSession, CrmOrder, CrmSettings } from '@/types/crm'

interface SettingsViewProps {
  settings: CrmSettings
  orders: CrmOrder[]
  session: AuthSession
  darkMode: boolean
  onToggleTheme: (dark: boolean) => void
  onSave: (next: Partial<CrmSettings>) => void
  onResetDemo: () => void
  onLogout: () => void
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  orders,
  session,
  darkMode,
  onToggleTheme,
  onSave,
  onResetDemo,
  onLogout,
}) => {
  const [form, setForm] = useState<CrmSettings>(settings)

  useEffect(() => {
    setForm(settings)
  }, [settings])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(form)
  }

  const avatar = getAvatarColors(session.studioName)

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.03em] leading-[1.05]">
          Настройки
        </h1>
        <p className="text-xs text-[var(--faint)] mt-1">
          Профиль студии, тема оформления и параметры базы данных
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        {/* Left Studio Profile Card */}
        <div className="s-card p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <span
              className="w-14 h-14 rounded-2xl text-lg font-bold flex items-center justify-center shrink-0"
              style={{ background: avatar.bg, color: avatar.text }}
            >
              {getInitials(form.studioName)}
            </span>
            <div className="min-w-0">
              <div className="text-[17px] font-bold truncate">{form.studioName}</div>
              <div className="text-xs text-[var(--faint)] truncate">
                {session.username} · {session.role}
              </div>
            </div>
          </div>

          <div className="s-tile p-3.5 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold">
              <Database className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-text)' }} />
              <span>PostgreSQL · Хранилище данных</span>
            </div>
            <p className="text-[var(--faint)] leading-relaxed">
              Данные изолированы по studioId, сессия защищена HttpOnly Refresh Cookie и политиками безопасности.
            </p>
          </div>

          <div className="s-tile p-3.5 space-y-2.5">
            <div className="text-xs font-semibold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--emerald)' }} />
              Тема интерфейса
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onToggleTheme(true)}
                className={cn(
                  'pressable h-9 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border',
                  darkMode
                    ? 'bg-[var(--accent)] text-white border-transparent'
                    : 'bg-[var(--glass-2)] border-[var(--line)] text-[var(--muted)]',
                )}
              >
                <Moon className="w-3.5 h-3.5" />
                Тёмная
              </button>
              <button
                type="button"
                onClick={() => onToggleTheme(false)}
                className={cn(
                  'pressable h-9 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border',
                  !darkMode
                    ? 'bg-[var(--accent)] text-white border-transparent'
                    : 'bg-[var(--glass-2)] border-[var(--line)] text-[var(--muted)]',
                )}
              >
                <Sun className="w-3.5 h-3.5" />
                Светлая
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => exportOrdersToCsv(orders)}
              className="s-btn-ghost w-full h-10 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Экспортировать заказы (CSV)
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="pressable w-full h-10 rounded-full text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer border"
              style={{
                background: 'var(--rose-bg)',
                color: 'var(--rose)',
                borderColor: 'transparent',
              }}
            >
              <LogOut className="w-3.5 h-3.5" />
              Выйти из аккаунта
            </button>
          </div>
        </div>

        {/* Right Form Card */}
        <form onSubmit={handleSubmit} className="xl:col-span-2 s-card p-5 sm:p-6 space-y-4">
          <h2 className="text-[16px] font-bold">Параметры студии</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--muted)]">Название студии</label>
              <input
                type="text"
                value={form.studioName}
                onChange={(e) => setForm({ ...form, studioName: e.target.value })}
                className="s-input w-full h-10 px-3"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--muted)]">WhatsApp студии</label>
              <input
                type="text"
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                className="s-input w-full h-10 px-3 tnum"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-[var(--muted)]">Адрес</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="s-input w-full h-10 px-3"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--muted)]">Email владельца</label>
              <input
                type="email"
                value={form.ownerEmail}
                onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                className="s-input w-full h-10 px-3"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--muted)]">План месяца (₸)</label>
              <input
                type="number"
                min={0}
                value={form.monthlyGoal}
                onChange={(e) => setForm({ ...form, monthlyGoal: Number(e.target.value) })}
                className="s-input w-full h-10 px-3 tnum"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--muted)]">Открытие</label>
              <input
                type="time"
                value={form.openTime}
                onChange={(e) => setForm({ ...form, openTime: e.target.value })}
                className="s-input w-full h-10 px-3 tnum"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--muted)]">Закрытие</label>
              <input
                type="time"
                value={form.closeTime}
                onChange={(e) => setForm({ ...form, closeTime: e.target.value })}
                className="s-input w-full h-10 px-3 tnum"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--muted)]">Количество боксов</label>
              <input
                type="number"
                min={1}
                max={50}
                value={form.boxesCount}
                onChange={(e) => setForm({ ...form, boxesCount: Number(e.target.value) })}
                className="s-input w-full h-10 px-3 tnum"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--muted)]">Шаг слота (мин)</label>
              <input
                type="number"
                min={15}
                max={240}
                value={form.slotStepMin}
                onChange={(e) => setForm({ ...form, slotStepMin: Number(e.target.value) })}
                className="s-input w-full h-10 px-3 tnum"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="s-btn-primary h-10 px-6 text-sm flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
            >
              <Save className="w-4 h-4" />
              Сохранить настройки
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
