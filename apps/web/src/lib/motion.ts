import type { Transition } from 'motion/react'

export const EASE_OUT = [0.23, 1, 0.32, 1] as const
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const

export const DRAWER_TRANSITION: Transition = {
  duration: 0.28,
  ease: EASE_DRAWER,
}

export const MODAL_TRANSITION: Transition = {
  duration: 0.2,
  ease: EASE_OUT,
}

export const PAGE_TRANSITION: Transition = {
  duration: 0.22,
  ease: EASE_OUT,
}

export const ROW_TRANSITION: Transition = {
  duration: 0.2,
  ease: EASE_OUT,
}
