/** 3183 -> "Bs 3.183,00" (formato boliviano, sin depender de ICU). */
export function bs(n: number): string {
  const [int, dec] = Math.abs(n).toFixed(2).split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${n < 0 ? '-' : ''}Bs ${grouped},${dec}`
}

/** 2.5 -> "2,50" para campos numéricos. */
export const num = (n: number) => String(n).replace('.', ',')

/** 130 -> "2 min 10 s" */
export function duration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m ? `${m} min ${s} s` : `${s} s`
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')

export const audioLabel = (seconds: number) => `0:${String(seconds).padStart(2, '0')}`
