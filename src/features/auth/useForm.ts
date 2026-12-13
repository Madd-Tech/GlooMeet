import { useState, type ChangeEvent, type FormEvent } from 'react'
import {
  firstErrorField,
  revalidateShown,
  validateAll,
  validateOne,
  type FormErrors,
  type Validators,
} from './formValidation'

type StringKeys<V> = { [K in keyof V]: V[K] extends string ? K : never }[keyof V] & string
type BooleanKeys<V> = { [K in keyof V]: V[K] extends boolean ? K : never }[keyof V] & string

/**
 * State form kecil untuk layar auth. Aturan tampil error ada di `formValidation.ts`.
 *
 * @example
 * const form = useForm({ email: '' }, { email: validateEmail })
 * <form onSubmit={form.handleSubmit(async (values) => { ... })} noValidate>
 *   <Input label="Email" {...form.text('email')} />
 */
export function useForm<V extends object>(initial: V, validators: Validators<V>) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<FormErrors<V>>({})

  function update<K extends keyof V>(name: K, value: V[K]) {
    const next = { ...values, [name]: value }
    setValues(next)
    setErrors((prev) => revalidateShown(validators, prev, next))
  }

  function blur(name: keyof V) {
    setErrors((prev) => validateOne(validators, prev, name, values))
  }

  /** Props untuk `<Input>`: name, value, onChange, onBlur, error. */
  function text<K extends StringKeys<V>>(name: K) {
    return {
      name,
      value: values[name] as string,
      onChange: (e: ChangeEvent<HTMLInputElement>) => update(name, e.target.value as V[K]),
      onBlur: () => blur(name),
      error: errors[name],
    }
  }

  /** Props untuk `<Checkbox>`: name, checked, onChange, onBlur, error. */
  function checkbox<K extends BooleanKeys<V>>(name: K) {
    return {
      name,
      checked: values[name] as boolean,
      onChange: (e: ChangeEvent<HTMLInputElement>) => update(name, e.target.checked as V[K]),
      onBlur: () => blur(name),
      error: errors[name],
    }
  }

  /** Tampilkan error dari server (mis. email sudah dipakai) di bawah field. */
  function setFieldError(name: keyof V, message: string) {
    setErrors((prev) => ({ ...prev, [name]: message }))
  }

  /**
   * Handler submit: validasi semua field; bila ada yang salah, fokus ke field
   * pertama yang salah dan `onValid` tidak dipanggil.
   */
  function handleSubmit(onValid: (values: V) => void | Promise<void>) {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const all = validateAll(validators, values)
      setErrors(all)
      const first = firstErrorField(validators, all)
      if (first !== null) {
        const field = event.currentTarget.elements.namedItem(String(first))
        if (field instanceof HTMLElement) field.focus()
        return
      }
      void onValid(values)
    }
  }

  return { values, errors, text, checkbox, setFieldError, handleSubmit }
}
