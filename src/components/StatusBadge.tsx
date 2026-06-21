import type { UrgencyLevel } from '@/types'
import { formatDaysLabel } from '@/lib/utils'

const COLORS: Record<UrgencyLevel, string> = {
  red: '#EF4444',
  yellow: '#F59E0B',
  green: '#22C55E',
}

interface StatusBadgeProps {
  urgencyLevel: UrgencyLevel
  days: number
}

export default function StatusBadge({ urgencyLevel, days }: StatusBadgeProps) {
  const color = COLORS[urgencyLevel]
  const label = !Number.isFinite(days) ? '无效' : formatDaysLabel(days)

  return (
    <span
      className="inline-flex items-center justify-center min-w-[44px] min-h-[22px] px-2.5 py-0.5 rounded-full text-xs font-medium text-white whitespace-nowrap"
      style={{ backgroundColor: color }}
    >
      {label}
    </span>
  )
}
