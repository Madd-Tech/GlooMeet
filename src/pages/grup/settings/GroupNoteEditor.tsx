import { Textarea } from '../../../components/ui'
import { countWords, NOTE_WORD_LIMIT } from '../../../features/groups'
import { SettingsSection } from './SettingsSection'

export function GroupNoteEditor({
  text,
  change,
}: {
  text: string
  change: (text: string) => void
}) {
  const words = countWords(text)
  return (
    <SettingsSection title="Catatan grup">
      <Textarea
        label="Catatan grup"
        rows={4}
        value={text}
        onChange={(e) => change(e.target.value)}
        className="bg-surface"
        hint={
          <span className="flex items-start gap-3">
            <span>
              Catatan ini tampil di atas chat dan nanti dipakai GlooAI sebagai memori grup.
            </span>
            <span className="num shrink-0">
              {words}/{NOTE_WORD_LIMIT} kata
            </span>
          </span>
        }
        error={
          words > NOTE_WORD_LIMIT
            ? 'Hapus ' + (words - NOTE_WORD_LIMIT) + ' kata lagi untuk menyimpan.'
            : undefined
        }
      />
    </SettingsSection>
  )
}
