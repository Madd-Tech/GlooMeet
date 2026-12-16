import { linkParts } from '../../../features/groups/chat/messageLinks'
import type { RendererProps } from '../../../features/groups/chat/messageRenderers'

export function TextMessageBubble({ message }: RendererProps<'text'>) {
  return (
    <p className="m-0 whitespace-pre-wrap [overflow-wrap:anywhere]">
      {linkParts(message.text).map((part, i) =>
        part.href ? (
          <a
            key={i}
            href={part.href}
            className="text-current underline underline-offset-2"
            target="_blank"
            rel="noopener noreferrer nofollow"
          >
            {part.text}
          </a>
        ) : (
          part.text
        ),
      )}
    </p>
  )
}
