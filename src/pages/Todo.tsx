import { useState } from 'react'
import {
  ClipboardList,
  RefreshCw,
  CheckCircle,
  Ban,
  Trash2,
  ChevronDown,
  ChevronUp,
  Clock,
} from 'lucide-react'
import { useStore } from '@/store/useStore'
import ActionSheet from '@/components/ActionSheet'
import { ACTION_LABELS } from '@/types'
import type { Material, OperationLog, OperationAction } from '@/types'
import { cn } from '@/lib/utils'

function daysUntil(dateStr: string): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const target = new Date(dateStr)
  target.setHours(0, 0, 0, 0)
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

interface ActionOption {
  label: string
  icon: React.ElementType
  color: string
  action: OperationAction
  detail: string
}

const ACTION_OPTIONS: ActionOption[] = [
  { label: '续证中', icon: RefreshCw, color: 'text-blue-500', action: 'renew', detail: '提交续证' },
  { label: '已换证', icon: CheckCircle, color: 'text-green-500', action: 'replace', detail: '完成换证' },
  { label: '停止采购', icon: Ban, color: 'text-orange-500', action: 'stop', detail: '停止采购' },
  { label: '报废', icon: Trash2, color: 'text-red-500', action: 'scrap', detail: '材料报废' },
]

function OperationTimeline({ logs }: { logs: OperationLog[] }) {
  if (logs.length === 0) {
    return (
      <p className="py-3 text-center text-xs text-gray-400">暂无操作记录</p>
    )
  }

  return (
    <div className="relative pl-5">
      {logs.map((log, i) => {
        const Icon =
          log.action === 'renew' ? RefreshCw :
          log.action === 'replace' ? CheckCircle :
          log.action === 'stop' ? Ban :
          log.action === 'scrap' ? Trash2 :
          Clock

        return (
          <div key={log.id} className="relative pb-4 last:pb-0">
            {i < logs.length - 1 && (
              <div className="absolute left-[-14px] top-5 h-full w-px bg-gray-200" />
            )}
            <div className="absolute left-[-18px] top-1 h-3 w-3 rounded-full border-2 border-white bg-gray-300" />
            <div className="flex items-start gap-2">
              <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xs font-medium text-gray-700">
                    {ACTION_LABELS[log.action]}
                  </span>
                  <span className="text-xs text-gray-400">
                    {log.operator}
                  </span>
                </div>
                <p className="text-xs text-gray-500">{log.detail}</p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {new Date(log.operatedAt).toLocaleString('zh-CN')}
                </p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function TodoCard({
  material,
  onAction,
}: {
  material: Material
  onAction: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const logs = useStore((s) => s.logs.filter((l) => l.materialId === material.id))
  const days = daysUntil(material.expireDate)
  const isToday = days <= 0

  return (
    <div
      className={cn(
        'rounded-lg border-l-4 bg-white shadow-sm',
        isToday ? 'border-l-red-500' : 'border-l-orange-400',
      )}
    >
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-gray-900 truncate">
              {material.name}
            </h3>
            <p className="mt-0.5 text-xs text-gray-500 truncate">
              {material.registrationNo}
            </p>
          </div>
          <button
            onClick={() => onAction(material.id)}
            className="shrink-0 rounded-lg bg-[#4F46E5] px-3 py-1.5 text-xs font-medium text-white active:bg-[#4338CA]"
          >
            处理
          </button>
        </div>

        <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            <span className={cn(isToday && 'font-semibold text-red-500')}>
              {material.expireDate}
            </span>
            <span className={cn(isToday && 'font-semibold text-red-500')}>
              （{isToday ? '今天到期' : `剩余${days}天`}）
            </span>
          </span>
        </div>

        <div className="mt-1.5 flex items-center gap-3 text-xs text-gray-400">
          <span>{material.department}</span>
          <span>库存 {material.remainingStock}</span>
        </div>
      </div>

      <div className="border-t border-gray-100 px-3 py-2">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-xs text-gray-500 active:text-gray-700"
        >
          查看记录
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
        {expanded && (
          <div className="mt-2">
            <OperationTimeline logs={logs} />
          </div>
        )}
      </div>
    </div>
  )
}

export default function Todo() {
  const [actionSheetId, setActionSheetId] = useState<string | null>(null)
  const getTodayTodos = useStore((s) => s.getTodayTodos)
  const handleMaterialAction = useStore((s) => s.handleMaterialAction)

  const todos = getTodayTodos()

  return (
    <div className="mx-auto max-w-md pb-20">
      <div className="flex items-center gap-2 px-4 py-4">
        <ClipboardList className="h-5 w-5 text-[#4F46E5]" />
        <h1 className="text-lg font-bold text-gray-900">今日待办</h1>
        {todos.length > 0 && (
          <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#4F46E5] px-1.5 text-xs font-semibold text-white">
            {todos.length}
          </span>
        )}
      </div>

      <div className="space-y-3 px-4">
        {todos.map((material) => (
          <TodoCard
            key={material.id}
            material={material}
            onAction={(id) => setActionSheetId(id)}
          />
        ))}

        {todos.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <ClipboardList className="mb-3 h-14 w-14" />
            <p className="text-sm">今日暂无待办事项，一切安全！</p>
          </div>
        )}
      </div>

      <ActionSheet
        title="选择处理方式"
        isOpen={actionSheetId !== null}
        onClose={() => setActionSheetId(null)}
      >
        <div className="space-y-1">
          {ACTION_OPTIONS.map((opt) => {
            const Icon = opt.icon
            return (
              <button
                key={opt.action}
                onClick={() => {
                  if (actionSheetId) {
                    handleMaterialAction(actionSheetId, opt.action, opt.detail)
                    setActionSheetId(null)
                  }
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left hover:bg-gray-50 active:bg-gray-100"
              >
                <Icon className={cn('h-5 w-5', opt.color)} />
                <span className="text-sm font-medium text-gray-700">
                  {opt.label}
                </span>
              </button>
            )
          })}
        </div>
      </ActionSheet>
    </div>
  )
}
