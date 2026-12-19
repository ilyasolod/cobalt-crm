'use client'

import React from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Activity, X } from 'lucide-react'
import { DRAWER_TRANSITION } from '@/lib/motion'
import type { ActivityEvent } from '@/types/crm'

interface ActivityDrawerProps {
  open: boolean
  events: ActivityEvent[]
  onClose: () => void
}

export const ActivityDrawer: React.FC<ActivityDrawerProps> = ({ open, events, onClose }) => {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end sm:p-3">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-[3px]"
          />
          <motion.aside
            initial={{ x: '105%' }}
            animate={{ x: 0 }}
            exit={{ x: '105%' }}
            transition={DRAWER_TRANSITION}
            className="s-float relative z-10 w-full sm:max-w-[420px] h-full sm:rounded-[26px] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[var(--accent-bg)] flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[17px] font-bold leading-tight truncate">Лента событий</h2>
                  <p className="text-xs text-[var(--faint)] truncate">Последняя активность студии</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="pressable w-9 h-9 rounded-full bg-[var(--well)] hover:bg-[var(--well-hover)] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-5 space-y-2.5">
              {events.map((ev) => (
                <div key={ev.id} className="s-tile p-3.5 flex items-start gap-3">
                  <span
                    className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                    style={{
                      background:
                        ev.tone === 'emerald'
                          ? 'var(--emerald)'
                          : ev.tone === 'amber'
                            ? 'var(--amber)'
                            : ev.tone === 'rose'
                              ? 'var(--rose)'
                              : ev.tone === 'cyan'
                                ? 'var(--cyan)'
                                : 'var(--accent)',
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-semibold break-words">{ev.title}</div>
                    <div className="text-xs text-[var(--muted)] mt-0.5 break-words">{ev.detail}</div>
                  </div>
                  <span className="tnum text-[11px] text-[var(--faint)] shrink-0">{ev.time}</span>
                </div>
              ))}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
