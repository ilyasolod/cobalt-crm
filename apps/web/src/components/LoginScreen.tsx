'use client'

import React, { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, Eye, EyeOff, Layers, Loader2, Lock, ShieldCheck, User } from 'lucide-react'
import { toast } from 'sonner'
import { hasConfiguredApi, loginWithCredentials } from '@/lib/api-client'
import { EASE_OUT } from '@/lib/motion'
import type { AuthSession } from '@/types/crm'

interface LoginScreenProps {
  onSuccess: (session: AuthSession) => void
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSuccess }) => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const apiMode = hasConfiguredApi()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!username.trim() || !password) {
      setError('Введите логин и пароль')
      return
    }
    setLoading(true)
    try {
      const session = await loginWithCredentials(username.trim(), password)
      toast.success(`Добро пожаловать, ${session.displayName}`)
      onSuccess(session)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Ошибка входа')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-dvh flex items-center justify-center p-4 overflow-x-hidden">
      <div className="crm-backdrop">
        <img src="/backdrop.webp" alt="" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
        className="s-card relative z-10 w-full max-w-[420px] p-6 sm:p-8 space-y-6 overflow-x-hidden"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3.5">
            <div
              className="w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0"
              style={{
                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                boxShadow: '0 8px 24px -6px rgba(37,99,235,0.6)',
              }}
            >
              <Layers className="w-6 h-6 text-white" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h1 className="text-[24px] font-bold tracking-[-0.03em] leading-tight">
                Cobalt
              </h1>
              <p className="text-xs text-[var(--muted)]">
                Управление детейлинг-студией
              </p>
            </div>
          </div>

          <div className="s-tile px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[var(--muted)]">
            <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-soft)' }} />
            <span>
              {apiMode
                ? 'Защищённое подключение · PostgreSQL API'
                : 'Защищённый вход в систему управления'}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on">
          <div className="space-y-1.5 min-w-0">
            <label htmlFor="crm-user" className="text-xs font-semibold text-[var(--muted)] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 shrink-0" />
              Логин
            </label>
            <input
              id="crm-user"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Введите логин"
              className="s-input w-full h-11 px-3.5"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label htmlFor="crm-pass" className="text-xs font-semibold text-[var(--muted)] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              Пароль
            </label>
            <div className="relative min-w-0">
              <input
                id="crm-pass"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="s-input w-full h-11 pl-3.5 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[var(--faint)] hover:text-[var(--text)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              className="rounded-[12px] px-3.5 py-2.5 text-xs font-medium break-words"
              style={{ background: 'var(--rose-bg)', color: 'var(--rose)' }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="s-btn-primary w-full h-11 text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Выполняем вход...
              </>
            ) : (
              <>
                Войти в систему
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  )
}
