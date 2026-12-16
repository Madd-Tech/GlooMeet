import { cn } from '../../lib/cn'

interface Props<T extends string> {
  label: string
  name: string
  options: readonly T[]
  value: T
  format: (option: T) => string
  onChange: (option: T) => void
  hideLabel?: boolean
}

/** Pilihan tunggal dengan navigasi tombol panah bawaan radio. */
export function SegmentedControl<T extends string>({
  name, label, options, value, format, onChange, hideLabel,
}: Props<T>) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className={hideLabel ? 'sr-only' : 'mb-2 text-label font-medium'}>{label}</legend>
      <div className="flex rounded-card bg-track p-1">
        {options.map((option) => (
          <label key={option} className={cn(
            'press flex min-h-11 min-w-11 flex-1 cursor-pointer items-center justify-center rounded-pill px-1 text-center text-caption font-medium wrap-anywhere',
            'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus has-disabled:cursor-not-allowed',
            value === option ? 'bg-pill text-pill-ink shadow-soft' : 'text-ink',
          )}>
            <input className="sr-only" type="radio" name={name} value={option}
              checked={value === option} onChange={() => onChange(option)} />
            {format(option)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
