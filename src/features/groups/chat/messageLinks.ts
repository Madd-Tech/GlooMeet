// Hanya tautan web. React meng-escape semua potongan sebagai teks biasa.
export function linkParts(text: string) {
  return text
    .split(/(https?:\/\/[^\s<>"']+)/gi)
    .flatMap((part, i): { text: string; href?: string }[] => {
      if (i % 2 === 0) return [{ text: part }]
      const url = part.replace(/[.,!?;:]+$/, '')
      try {
        const parsed = new URL(url)
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:')
          return [{ text: url, href: parsed.href }, { text: part.slice(url.length) }]
      } catch {
        /* URL tidak valid tetap berupa teks */
      }
      return [{ text: part }]
    })
}
