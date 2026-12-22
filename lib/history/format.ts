export function formatBps(bps: number | null | undefined): string {
  if (bps === null || bps === undefined) return "—"
  const mbps = bps / 1e6
  if (mbps >= 1000) return `${(mbps / 1000).toFixed(mbps >= 10_000 ? 1 : 2)} Gbps`
  return `${mbps.toFixed(mbps >= 100 ? 0 : mbps >= 10 ? 1 : 2)} Mbps`
}

/** 坐标轴用的短写法 */
export function formatBpsShort(bps: number): string {
  if (bps === 0) return "0"
  return bps >= 1e9 ? `${Number((bps / 1e9).toFixed(2))}G` : `${Number((bps / 1e6).toFixed(2))}M`
}

export function formatCount(n: number): string {
  return n >= 10_000 ? `${Number((n / 1000).toFixed(1))}k` : String(Math.round(n))
}

export function formatTraffic(gb: number): string {
  return gb >= 1000 ? `${(gb / 1000).toFixed(2)} TB` : `${gb.toFixed(1)} GB`
}

/** 纵轴刻度：取整数好读的间隔，最多 5 条线。 */
export function niceTicks(max: number): number[] {
  const rough = max / 4
  const base = 10 ** Math.floor(Math.log10(rough))
  const step = base * ([1, 2, 2.5, 5].find((m) => m * base >= rough) ?? 10)
  return Array.from({ length: Math.ceil(max / step - 1e-9) + 1 }, (_, i) => i * step)
}

/** 横轴刻度：一天内对齐到整 6 小时，更长的对齐到零点（按浏览器时区）。参数和返回都是毫秒。 */
export function timeTicks(from: number, to: number): number[] {
  const days = (to - from) / 86_400_000
  const ticks: number[] = []
  const cursor = new Date(from)
  cursor.setHours(0, 0, 0, 0)
  while (cursor.getTime() <= to) {
    if (cursor.getTime() >= from) ticks.push(cursor.getTime())
    if (days <= 1.5) cursor.setHours(cursor.getHours() + 6)
    else cursor.setDate(cursor.getDate() + (days <= 8 ? 1 : 5))
  }
  return ticks
}
