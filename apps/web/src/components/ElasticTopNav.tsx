'use client'

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { Bell, CheckCheck, Inbox, Layers } from 'lucide-react'
import { cn, getAvatarColors, getInitials } from '@/lib/utils'
import type { ActivityEvent, NavTab } from '@/types/crm'

export const TOP_TABS: { id: NavTab; label: string }[] = [
  { id: 'overview', label: 'Обзор' },
  { id: 'orders', label: 'Заказы' },
  { id: 'clients', label: 'Клиенты' },
  { id: 'calendar', label: 'График' },
  { id: 'finance', label: 'Финансы' },
  { id: 'services', label: 'Услуги' },
  { id: 'settings', label: 'Настройки' },
]

interface ElasticTopNavProps {
  activeTab: NavTab
  onSelectTab: (tab: NavTab) => void
  studioName: string
  unreadCount: number
  notifications: ActivityEvent[]
  onMarkAllRead: () => void
  onOpenActivity: () => void
  onOpenSettings: () => void
}

export const ElasticTopNav: React.FC<ElasticTopNavProps> = ({
  activeTab,
  onSelectTab,
  studioName,
  unreadCount,
  notifications,
  onMarkAllRead,
  onOpenActivity,
  onOpenSettings,
}) => {
  const navRef = useRef<HTMLDivElement>(null)
  const scrollWrapRef = useRef<HTMLDivElement>(null)
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const prevLeftRef = useRef<number | null>(null)
  const [notifOpen, setNotifOpen] = useState(false)
  const [ready, setReady] = useState(false)

  // Elastic dual-edge liquid glass droplet physics
  const pillLeft = useMotionValue(0)
  const pillRight = useMotionValue(0)
  const pillScaleY = useMotionValue(1)
  const pillWidth = useTransform([pillLeft, pillRight], ([l, r]: number[]) => Math.max(24, r - l))

  const measureAndAnimate = (tab: NavTab, immediate = false) => {
    const el = btnRefs.current[tab]
    if (!el) return

    const targetL = el.offsetLeft
    const targetR = el.offsetLeft + el.offsetWidth

    if (immediate || prevLeftRef.current === null) {
      pillLeft.set(targetL)
      pillRight.set(targetR)
      pillScaleY.set(1)
      prevLeftRef.current = targetL
      setReady(true)
      return
    }

    const movingRight = targetL >= prevLeftRef.current
    prevLeftRef.current = targetL

    const leadSpring = { type: 'spring' as const, stiffness: 560, damping: 29, mass: 0.72 }
    const trailSpring = { type: 'spring' as const, stiffness: 270, damping: 22, mass: 1.05, delay: 0.055 }

    if (movingRight) {
      animate(pillRight, targetR, leadSpring)
      animate(pillLeft, targetL, trailSpring)
    } else {
      animate(pillLeft, targetL, leadSpring)
      animate(pillRight, targetR, trailSpring)
    }

    animate(pillScaleY, [1, 0.88, 1.02, 1], {
      duration: 0.4,
      times: [0, 0.35, 0.75, 1],
      ease: [0.23, 1, 0.32, 1],
    })

    // Ensure active tab stays scrolled into view on narrow phones
    const wrap = scrollWrapRef.current
    if (wrap && wrap.scrollWidth > wrap.clientWidth) {
      const targetScroll = el.offsetLeft - wrap.clientWidth / 2 + el.offsetWidth / 2
      wrap.scrollTo({ left: Math.max(0, targetScroll), behavior: 'smooth' })
    }
  }

  useLayoutEffect(() => {
    measureAndAnimate(activeTab, !ready)
  }, [activeTab])

  useEffect(() => {
    const onResize = () => measureAndAnimate(activeTab, true)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false)
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('keydown', onKey)
    }
  }, [activeTab])

  const avatar = getAvatarColors(studioName)

  return (
    <header className="relative z-30 w-full max-w-[1840px] mx-auto px-3 sm:px-4 md:px-7 pt-3 sm:pt-4 pb-2">
      {/* Clean 2-row flex layout on mobile (< lg) eliminates grid overlap completely */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        {/* Mobile row 1 / Desktop left+right split via contents */}
        <div className="flex items-center justify-between gap-2 lg:contents">
          {/* Brand Mark */}
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="pressable flex items-center gap-2.5 cursor-pointer shrink-0 lg:order-1"
          >
            <span
              className="w-9 h-9 sm:w-[38px] sm:h-[38px] rounded-[12px] flex items-center justify-center shrink-0"
              style={{
                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                boxShadow: '0 6px 18px -4px rgba(37, 99, 235, 0.55)',
              }}
            >
              <Layers className="w-[18px] h-[18px] text-white" strokeWidth={2.4} />
            </span>
            <span className="text-[18px] sm:text-[20px] font-bold tracking-[-0.03em] leading-none">
              Cobalt
            </span>
          </button>

          {/* Right Utility Controls */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 relative lg:order-3 shrink-0">
            <button
              type="button"
              onClick={onOpenActivity}
              title="Лента событий"
              aria-label="Лента событий"
              className="pressable s-pill-bar w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <Inbox className="w-[17px] h-[17px]" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                title="Уведомления"
                aria-label="Уведомления"
                className="pressable s-pill-bar w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer relative"
              >
                <Bell className="w-[17px] h-[17px]" />
                {unreadCount > 0 && (
                  <span
                    className="absolute top-2 right-2.5 w-2 h-2 rounded-full ring-2 ring-[var(--bg)]"
                    style={{ background: 'var(--accent)' }}
                  />
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  {/* Fixed full-width sheet on mobile so it NEVER clips off-screen */}
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                    className="s-float fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2.5 sm:w-[340px] rounded-[20px] p-4 z-50 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold">Уведомления</span>
                      <button
                        type="button"
                        onClick={() => {
                          onMarkAllRead()
                          setNotifOpen(false)
                        }}
                        className="text-xs font-semibold flex items-center gap-1 cursor-pointer hover:opacity-80"
                        style={{ color: 'var(--accent-text)' }}
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Прочитать все
                      </button>
                    </div>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {notifications.slice(0, 5).map((n) => (
                        <div key={n.id} className="s-tile p-2.5 flex items-start gap-2.5 text-xs">
                          <span
                            className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                            style={{
                              background:
                                n.tone === 'emerald'
                                  ? 'var(--emerald)'
                                  : n.tone === 'amber'
                                    ? 'var(--amber)'
                                    : n.tone === 'rose'
                                      ? 'var(--rose)'
                                      : n.tone === 'cyan'
                                        ? 'var(--cyan)'
                                        : 'var(--accent)',
                            }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-[var(--text)] break-words">{n.title}</div>
                            <div className="text-[var(--muted)] mt-0.5 break-words">{n.detail}</div>
                          </div>
                          <span className="text-[10.5px] text-[var(--faint)] shrink-0 tnum">{n.time}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              title="Настройки студии"
              aria-label="Настройки студии"
              className="pressable w-9 h-9 sm:w-10 sm:h-10 rounded-full font-bold text-xs flex items-center justify-center cursor-pointer border border-white/25 shrink-0"
              style={{ background: avatar.bg, color: avatar.text }}
            >
              {getInitials(studioName)}
            </button>
          </div>
        </div>

        {/* Elastic Liquid Glass Navigation Pill Bar (horizontally scrollable without clipping on phones) */}
        <div
          ref={scrollWrapRef}
          className="w-full lg:w-auto overflow-x-auto no-scrollbar lg:order-2 flex justify-start lg:justify-center"
        >
          <nav
            ref={navRef}
            aria-label="Основная навигация"
            className="s-pill-bar relative inline-flex items-center p-1 sm:p-1.5 gap-0.5 select-none shrink-0"
          >
            <motion.div
              aria-hidden="true"
              style={{
                left: pillLeft,
                width: pillWidth,
                scaleY: pillScaleY,
                opacity: ready ? 1 : 0,
                background: 'var(--pill-glass)',
                border: '1px solid var(--pill-border)',
                backdropFilter: 'blur(16px) saturate(180%)',
                WebkitBackdropFilter: 'blur(16px) saturate(180%)',
                boxShadow:
                  'inset 0 1px 1px rgba(255,255,255,0.32), 0 8px 20px -6px rgba(37,99,235,0.45)',
              }}
              className="pointer-events-none absolute top-1 bottom-1 sm:top-1.5 sm:bottom-1.5 rounded-full will-change-transform"
            />

            {TOP_TABS.map((tab) => {
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    btnRefs.current[tab.id] = el
                  }}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={cn(
                    'relative z-10 px-3 sm:px-4 h-8 sm:h-9 rounded-full text-[13px] sm:text-[13.5px] font-semibold tracking-[-0.01em] whitespace-nowrap cursor-pointer transition-colors duration-200 focus:outline-none',
                    isActive
                      ? 'text-[var(--pill-text)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]',
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>
      </div>
    </header>
  )
}
