import type { UrgencyLevel } from '@/types'

const COLORS: Record<UrgencyLevel, string> = {
  red: '#EF4444',
  yellow: '#F59E0B',
  green: '#22C55E',
}

function formatDays(days: number): string {
  if (days === 0) return '今天'
  if (days === 1) return '明天'
  return `${days}天后`
}

interface StatusBadgeProps {
  urgencyLevel: UrgencyLevel
  days: number
}

export default function StatusBadge({ urgencyLevel, days }: StatusBadgeProps) {
  const color = COLORS[urgencyLevel]

  return (
    <span
      className="inline-flex items-center justify-center min-w-[44px] min-h-[22px] px-2.5 py-0.5 rounded-full text-xs font-medium text-white whitespace-nowrap"
      style={{ backgroundColor: color }}
    >
      {formatDays(days)}
    </span>
  )
}
