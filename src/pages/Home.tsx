import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Inbox } from 'lucide-react'
import { useStore } from '@/store/useStore'
import MaterialCard from '@/components/MaterialCard'
import type { MaterialCategory, UrgencyLevel } from '@/types'
import { CATEGORY_LABELS } from '@/types'
import { cn } from '@/lib/utils'

type CategoryFilter = MaterialCategory | 'all'

const URGENCY_META: Record<UrgencyLevel, { label: string; bg: string; ring: string }> = {
  red: { label: '今天必须处理', bg: 'bg-red-500', ring: 'ring-red-500' },
  yellow: { label: '本周关注', bg: 'bg-yellow-500', ring: 'ring-yellow-500' },
  green: { label: '暂时安全', bg: 'bg-green-500', ring: 'ring-green-500' },
}

const CATEGORY_TABS: { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'injection', label: CATEGORY_LABELS.injection },
  { value: 'device_dressing', label: CATEGORY_LABELS.device_dressing },
  { value: 'disposable', label: CATEGORY_LABELS.disposable },
]

export default function Home() {
  const navigate = useNavigate()
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyLevel | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all')

  const getUrgencyStats = useStore((s) => s.getUrgencyStats)
  const getFilteredMaterials = useStore((s) => s.getFilteredMaterials)

  const stats = getUrgencyStats()
  const materials = getFilteredMaterials(
    categoryFilter === 'all' ? undefined : categoryFilter,
    urgencyFilter ?? undefined,
  )

  return (
    <div className="mx-auto max-w-md pb-20">
      <div className="flex items-center justify-around px-6 py-5">
        {(['red', 'yellow', 'green'] as UrgencyLevel[]).map((level) => {
          const meta = URGENCY_META[level]
          const isActive = urgencyFilter === level
          return (
            <button
              key={level}
              onClick={() => setUrgencyFilter(isActive ? null : level)}
              className="flex flex-col items-center gap-1.5"
            >
              <div
                className={cn(
                  'flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold text-white',
                  meta.bg,
                  isActive && 'ring-[3px] ring-offset-2',
                  isActive && meta.ring,
                )}
              >
                {stats[level]}
              </div>
              <span className="text-xs text-gray-500">{meta.label}</span>
            </button>
          )
        })}
      </div>

      <div className="flex gap-2 overflow-x-auto px-4 pb-3 scrollbar-hide">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setCategoryFilter(tab.value)}
            className={cn(
              'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
              categoryFilter === tab.value
                ? 'bg-[#4F46E5] text-white'
                : 'bg-gray-100 text-gray-600',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-3 px-4">
        {materials.map((material) => (
          <MaterialCard
            key={material.id}
            material={material}
            onClick={(m) => navigate(`/material/${m.id}`)}
          />
        ))}

        {materials.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Inbox className="mb-3 h-12 w-12" />
            <p className="text-sm">暂无匹配的耗材</p>
          </div>
        )}
      </div>
    </div>
  )
}
