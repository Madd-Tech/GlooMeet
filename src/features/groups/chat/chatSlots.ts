import { createElement, type ComponentType } from 'react'
import type { ChatSlots } from './chatTypes'
const slots: { [K in keyof ChatSlots]?: ComponentType<ChatSlots[K]> } = {}

/** Daftarkan dari src/features/<fitur>/chatExtensions/*.ts. Slot kosong tidak mengambil ruang. */
export function registerChatSlot<K extends keyof ChatSlots>(
  key: K,
  component: ComponentType<ChatSlots[K]>,
) {
  Object.assign(slots, { [key]: component })
}
export function chatSlot<K extends keyof ChatSlots>(key: K, props: ChatSlots[K]) {
  const component: ComponentType<ChatSlots[K]> | undefined = slots[key]
  return component ? createElement(component, props) : null
}
