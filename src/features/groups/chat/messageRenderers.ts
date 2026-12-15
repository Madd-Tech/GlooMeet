import { createElement, type ComponentType, type ReactNode } from 'react'
import type { Message, MessageType } from '../../../types'
import type { ChatContext } from './chatTypes'

export type RendererProps<K extends MessageType> = ChatContext & {
  message: Extract<Message, { type: K }>
}
const renderers = new Map<MessageType, (props: ChatContext & { message: Message }) => ReactNode>()

/** TypeScript menyempitkan props.message ke tipe yang didaftarkan. */
export function registerMessageRenderer<K extends MessageType>(
  type: K,
  Component: ComponentType<RendererProps<K>>,
) {
  renderers.set(type, (props) => createElement(Component, props as RendererProps<K>))
}
export function renderMessage(context: ChatContext, message: Message) {
  const render = renderers.get(message.type)
  return render ? render({ ...context, message }) : 'Pesan ini belum didukung di versi ini'
}
