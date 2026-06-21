import { useState, useRef } from 'react'
import {
  ClipboardList,
  RefreshCw,
  CheckCircle,
  Ban,
  Trash2,
  ChevronDown,
  ChevronUp,
  Clock,
  Camera,
  Plus,
  AlertCircle,
  Circle,
} from 'lucide-react'
import { useStore } from '@/store/useStore'
import ActionSheet from '@/components/ActionSheet'
import { ACTION_LABELS, CERT_TYPE_LABELS, STATUS_LABELS } from '@/types'
import type { Material, OperationLog, OperationAction, CertificateType } from '@/types'
import { daysBetween, cn, formatDaysLabel, fileToBase64 } from '@/lib/utils'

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

const CERT_TYPES: CertificateType[] = ['registration', 'authorization', 'inspection']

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
  const certificates = useStore((s) =>
    s.certificates.filter((c) => c.materialId === material.id && !c.archived),
  )
  const days = daysBetween(material.expireDate)
  const isToday = Number.isFinite(days) && days <= 0
  const daysLabel = Number.isFinite(days) ? formatDaysLabel(days) : '无效'
  const isRenewing = material.status === 'renewing'

  const uploadedCertTypes = new Set(certificates.map((c) => c.type))
  const missingCertTypes = CERT_TYPES.filter((t) => !uploadedCertTypes.has(t))
  const certProgress = uploadedCertTypes.size

  const borderColor = isRenewing
    ? 'border-l-blue-500'
    : isToday
      ? 'border-l-red-500'
      : 'border-l-orange-400'

  return (
    <div
      className={cn(
        'rounded-lg border-l-4 bg-white shadow-sm',
        borderColor,
      )}
    >
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-gray-900 truncate">
                {material.name}
              </h3>
              {isRenewing && (
                <span className="shrink-0 inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-600 border border-blue-100">
                  {STATUS_LABELS.renewing}
                </span>
              )}
            </div>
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
              （{daysLabel}）
            </span>
          </span>
        </div>

        <div className="mt-1.5 flex items-center gap-3 text-xs text-gray-400">
          <span>{material.department}</span>
          <span>库存 {material.remainingStock}</span>
        </div>

        {isRenewing && (
          <div className="mt-3 rounded-lg bg-blue-50/50 border border-blue-100 p-2.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-blue-700">
                已补 {certProgress}/3 类证照
              </span>
            </div>
            <div className="flex items-center gap-2 mb-2">
              {CERT_TYPES.map((type) => {
                const uploaded = uploadedCertTypes.has(type)
                return (
                  <div
                    key={type}
                    className="flex items-center gap-1 text-[10px]"
                  >
                    {uploaded ? (
                      <CheckCircle className="h-3.5 w-3.5 text-green-500 shrink-0" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-gray-300 shrink-0" />
                    )}
                    <span
                      className={cn(
                        uploaded ? 'text-gray-600' : 'text-gray-400',
                      )}
                    >
                      {CERT_TYPE_LABELS[type]}
                    </span>
                  </div>
                )
              })}
            </div>
            <p className="text-[10px] text-blue-600">
              {missingCertTypes.length === 0
                ? '证照齐全'
                : `还缺：${missingCertTypes.map((t) => CERT_TYPE_LABELS[t]).join('、')}`}
            </p>
          </div>
        )}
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
  const [renewSheetOpen, setRenewSheetOpen] = useState(false)
  const [renewMaterialId, setRenewMaterialId] = useState<string | null>(null)

  const [newExpireDate, setNewExpireDate] = useState('')
  const [newBatchNo, setNewBatchNo] = useState('')
  const [newRegistrationNo, setNewRegistrationNo] = useState('')
  const [newAuthLetterNo, setNewAuthLetterNo] = useState('')
  const [newInspectionReportNo, setNewInspectionReportNo] = useState('')

  const [renewImages, setRenewImages] = useState<Array<{ type: CertificateType; base64: string }>>([])
  const [renewErrors, setRenewErrors] = useState<{ newExpireDate?: string }>({})
  const [pendingCertType, setPendingCertType] = useState<CertificateType | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const materials = useStore((s) => s.materials)
  const handleMaterialAction = useStore((s) => s.handleMaterialAction)
  const renewMaterial = useStore((s) => s.renewMaterial)

  const urgentTodos = materials.filter((m) => {
    if (m.status !== 'pending') return false
    const days = daysBetween(m.expireDate)
    if (!Number.isFinite(days)) return false
    return days <= 3
  }).sort((a, b) => daysBetween(a.expireDate) - daysBetween(b.expireDate))

  const renewingMaterials = materials.filter((m) => m.status === 'renewing')
    .sort((a, b) => {
      const daysA = daysBetween(a.expireDate)
      const daysB = daysBetween(b.expireDate)
      if (!Number.isFinite(daysA)) return 1
      if (!Number.isFinite(daysB)) return -1
      return daysA - daysB
    })

  const resetRenewForm = () => {
    setNewExpireDate('')
    setNewBatchNo('')
    setNewRegistrationNo('')
    setNewAuthLetterNo('')
    setNewInspectionReportNo('')
    setRenewImages([])
    setRenewErrors({})
    setPendingCertType(null)
  }

  const handleActionSelect = (opt: ActionOption) => {
    if (!actionSheetId) return

    if (opt.action === 'renew') {
      setActionSheetId(null)
      setRenewMaterialId(actionSheetId)
      resetRenewForm()
      setRenewSheetOpen(true)
    } else {
      handleMaterialAction(actionSheetId, opt.action, opt.detail)
      setActionSheetId(null)
    }
  }

  const handleCertUploadClick = (type: CertificateType) => {
    setPendingCertType(type)
    setTimeout(() => fileInputRef.current?.click(), 0)
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !pendingCertType) return

    try {
      const base64 = await fileToBase64(file)
      setRenewImages((prev) => {
        const filtered = prev.filter((img) => img.type !== pendingCertType)
        return [...filtered, { type: pendingCertType, base64 }]
      })
    } catch {
      // ignore
    }

    setPendingCertType(null)
    e.target.value = ''
  }

  const getRenewImageByType = (type: CertificateType) =>
    renewImages.find((img) => img.type === type)

  const handleConfirmRenew = () => {
    const errors: { newExpireDate?: string } = {}
    if (!newExpireDate.trim()) {
      errors.newExpireDate = '请选择新到期日'
    }
    setRenewErrors(errors)

    if (Object.keys(errors).length > 0) return
    if (!renewMaterialId) return

    const newCertificates = renewImages.map((img) => ({
      type: img.type,
      imageBase64: img.base64,
    }))

    renewMaterial(renewMaterialId, {
      newExpireDate,
      newCertificates,
      newBatchNo: newBatchNo.trim() || undefined,
      newRegistrationNo: newRegistrationNo.trim() || undefined,
      newAuthLetterNo: newAuthLetterNo.trim() || undefined,
      newInspectionReportNo: newInspectionReportNo.trim() || undefined,
    })

    setRenewSheetOpen(false)
    setRenewMaterialId(null)
    resetRenewForm()
  }

  const handleCancelRenew = () => {
    setRenewSheetOpen(false)
    setRenewMaterialId(null)
    resetRenewForm()
  }

  return (
    <div className="mx-auto max-w-md pb-20">
      <div className="flex items-center gap-2 px-4 py-4">
        <ClipboardList className="h-5 w-5 text-[#4F46E5]" />
        <h1 className="text-lg font-bold text-gray-900">今日待办</h1>
        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#4F46E5] px-1.5 text-xs font-semibold text-white">
          {urgentTodos.length + renewingMaterials.length}
        </span>
      </div>

      <div className="space-y-6 px-4">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="h-4 w-4 text-red-500" />
            <h2 className="text-sm font-semibold text-gray-800">今日必须处理</h2>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-100 px-1.5 text-xs font-semibold text-red-600">
              {urgentTodos.length}
            </span>
          </div>
          <div className="space-y-3">
            {urgentTodos.map((material) => (
              <TodoCard
                key={material.id}
                material={material}
                onAction={(id) => setActionSheetId(id)}
              />
            ))}
            {urgentTodos.length === 0 && (
              <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 py-6 text-center">
                <p className="text-xs text-gray-400">今日无紧急待办</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-3">
            <RefreshCw className="h-4 w-4 text-blue-500" />
            <h2 className="text-sm font-semibold text-gray-800">续证进行中</h2>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-blue-100 px-1.5 text-xs font-semibold text-blue-600">
              {renewingMaterials.length}
            </span>
          </div>
          <div className="space-y-3">
            {renewingMaterials.map((material) => (
              <TodoCard
                key={material.id}
                material={material}
                onAction={(id) => setActionSheetId(id)}
              />
            ))}
            {renewingMaterials.length === 0 && (
              <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 py-6 text-center">
                <p className="text-xs text-gray-400">暂无续证中的材料</p>
              </div>
            )}
          </div>
        </div>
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
                onClick={() => handleActionSelect(opt)}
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

      <ActionSheet
        title="续证资料录入"
        isOpen={renewSheetOpen}
        onClose={handleCancelRenew}
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              新到期日 <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={newExpireDate}
              onChange={(e) => {
                setNewExpireDate(e.target.value)
                if (renewErrors.newExpireDate) {
                  setRenewErrors((prev) => ({ ...prev, newExpireDate: undefined }))
                }
              }}
              className={cn(
                'w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition-colors',
                renewErrors.newExpireDate
                  ? 'border-red-300 focus:border-red-500 focus:ring-1 focus:ring-red-200'
                  : 'border-gray-200 focus:border-[#4F46E5] focus:ring-1 focus:ring-indigo-200',
              )}
            />
            {renewErrors.newExpireDate && (
              <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                <AlertCircle className="h-3 w-3" />
                {renewErrors.newExpireDate}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              新批号
            </label>
            <input
              type="text"
              value={newBatchNo}
              onChange={(e) => setNewBatchNo(e.target.value)}
              placeholder="请输入新批号"
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition-colors focus:border-[#4F46E5] focus:ring-1 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              新注册证号
            </label>
            <input
              type="text"
              value={newRegistrationNo}
              onChange={(e) => setNewRegistrationNo(e.target.value)}
              placeholder="请输入新注册证号"
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition-colors focus:border-[#4F46E5] focus:ring-1 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              新授权书编号
            </label>
            <input
              type="text"
              value={newAuthLetterNo}
              onChange={(e) => setNewAuthLetterNo(e.target.value)}
              placeholder="请输入新授权书编号"
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition-colors focus:border-[#4F46E5] focus:ring-1 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              新检测报告编号
            </label>
            <input
              type="text"
              value={newInspectionReportNo}
              onChange={(e) => setNewInspectionReportNo(e.target.value)}
              placeholder="请输入新检测报告编号"
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition-colors focus:border-[#4F46E5] focus:ring-1 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-gray-700">
              三类证照图片
            </label>
            <div className="grid grid-cols-3 gap-2">
              {CERT_TYPES.map((type) => {
                const img = getRenewImageByType(type)
                if (img) {
                  return (
                    <button
                      key={type}
                      onClick={() => handleCertUploadClick(type)}
                      className="relative aspect-[3/4] overflow-hidden rounded-lg"
                    >
                      <img
                        src={img.base64}
                        alt={CERT_TYPE_LABELS[type]}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-1.5 pb-1 pt-5">
                        <span className="text-[10px] font-medium text-white">
                          {CERT_TYPE_LABELS[type]}
                        </span>
                      </div>
                    </button>
                  )
                }
                return (
                  <button
                    key={type}
                    onClick={() => handleCertUploadClick(type)}
                    className="relative aspect-[3/4] flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 bg-white transition-colors active:bg-gray-50"
                  >
                    <Camera className="h-5 w-5 text-gray-400" />
                    <span className="text-[10px] text-gray-500">
                      {CERT_TYPE_LABELS[type]}
                    </span>
                    <Plus className="absolute right-1 top-1 h-3 w-3 text-gray-400" />
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={handleCancelRenew}
              className="flex-1 rounded-lg bg-gray-100 px-4 py-2.5 text-sm font-medium text-gray-700 active:bg-gray-200"
            >
              取消
            </button>
            <button
              onClick={handleConfirmRenew}
              className="flex-1 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-medium text-white active:bg-[#4338CA]"
            >
              确认完成续证
            </button>
          </div>
        </div>
      </ActionSheet>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  )
}
