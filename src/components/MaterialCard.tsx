import { AlertTriangle } from 'lucide-react'
import type { Material, UrgencyLevel } from '@/types'
import { CERT_TYPE_LABELS } from '@/types'
import { getUrgencyLevel, isStockWarning } from '@/store/useStore'
import { cn } from '@/lib/utils'
import StatusBadge from '@/components/StatusBadge'

const URGENCY_COLORS: Record<UrgencyLevel, string> = {
  red: '#EF4444',
  yellow: '#F59E0B',
  green: '#22C55E',
}

function getDaysRemaining(expireDate: string): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const exp = new Date(expireDate)
  exp.setHours(0, 0, 0, 0)
  return Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

interface MaterialCardProps {
  material: Material
  onClick?: (material: Material) => void
  showStockWarning?: boolean
}

export default function MaterialCard({ material, onClick, showStockWarning }: MaterialCardProps) {
  const days = getDaysRemaining(material.expireDate)
  const urgency = getUrgencyLevel(material.expireDate)
  const borderColor = URGENCY_COLORS[urgency]
  const hasStockWarning = showStockWarning ?? isStockWarning(material)

  return (
    <div
      onClick={() => onClick?.(material)}
      className={cn(
        'relative bg-white rounded-lg overflow-hidden shadow-sm min-h-[44px]',
        'active:bg-gray-50 transition-colors cursor-pointer',
      )}
    >
      <div
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ backgroundColor: borderColor }}
      />

      <div className="pl-4 pr-3 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-medium text-gray-900 truncate">
              {material.name}
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              {CERT_TYPE_LABELS.registration} · {material.expireDate}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              {material.department}
            </p>
          </div>

          <StatusBadge urgencyLevel={urgency} days={days} />
        </div>

        {hasStockWarning && (
          <div className="flex items-center gap-1.5 mt-2 px-2 py-1.5 bg-orange-50 rounded text-xs text-orange-600">
            <AlertTriangle size={14} className="shrink-0" />
            <span>库存较多，建议联系医生减少领用</span>
          </div>
        )}
      </div>
    </div>
  )
}
