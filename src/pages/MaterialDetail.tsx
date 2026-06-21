import { useState, useRef, useCallback, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Save,
  Camera,
  Plus,
  Trash2,
  AlertCircle,
  History,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Archive,
  Image as ImageIcon,
  FileText,
  Clock,
  X,
  RefreshCw,
  Ban,
} from 'lucide-react'
import { useStore, getUrgencyLevel } from '@/store/useStore'
import type {
  MaterialCategory,
  CertificateType,
  Certificate,
  OperationLog,
  OperationAction,
} from '@/types'
import {
  CATEGORY_LABELS,
  CERT_TYPE_LABELS,
  STATUS_LABELS,
  ACTION_LABELS,
} from '@/types'
import { cn, fileToBase64, daysBetween, formatDaysLabel } from '@/lib/utils'
import Toast from '@/components/Toast'

const certTypes: CertificateType[] = ['registration', 'authorization', 'inspection']

interface FormErrors {
  name?: string
  expireDate?: string
  batchNo?: string
  remainingStock?: string
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string
  required?: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-500">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
      {error && (
        <span className="flex items-center gap-1 text-[11px] text-red-500">
          <AlertCircle className="h-3 w-3" />
          {error}
        </span>
      )}
    </div>
  )
}

function inputClass(hasError?: boolean) {
  return cn(
    'w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors',
    hasError
      ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100'
      : 'border-gray-200 focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100',
  )
}

const URGENCY_PILL: Record<'red' | 'yellow' | 'green', string> = {
  red: 'bg-red-50 text-red-600 ring-1 ring-red-200',
  yellow: 'bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200',
  green: 'bg-green-50 text-green-600 ring-1 ring-green-200',
}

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
          log.action === 'renew'
            ? RefreshCw
            : log.action === 'replace'
              ? CheckCircle
              : log.action === 'stop'
                ? Ban
                : log.action === 'scrap'
                  ? Trash2
                  : log.action === 'photo_upload'
                    ? Camera
                    : Clock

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
                  <span className="text-xs text-gray-400">{log.operator}</span>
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

export default function MaterialDetail() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()

  const material = useStore((s) => s.materials.find((m) => m.id === id))
  const materialCerts = useStore((s) =>
    s.certificates.filter((c) => c.materialId === id),
  )
  const materialLogs = useStore((s) =>
    s.logs.filter((l) => l.materialId === id),
  )
  const operator = useStore((s) => s.operator)
  const updateMaterialFull = useStore((s) => s.updateMaterialFull)

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({})

  const [name, setName] = useState(material?.name ?? '')
  const [barcode, setBarcode] = useState(material?.barcode ?? '')
  const [category, setCategory] = useState<MaterialCategory>(
    material?.category ?? 'injection',
  )
  const [registrationNo, setRegistrationNo] = useState(
    material?.registrationNo ?? '',
  )
  const [authLetterNo, setAuthLetterNo] = useState(material?.authLetterNo ?? '')
  const [inspectionReportNo, setInspectionReportNo] = useState(
    material?.inspectionReportNo ?? '',
  )
  const [expireDate, setExpireDate] = useState(material?.expireDate ?? '')
  const [batchNo, setBatchNo] = useState(material?.batchNo ?? '')
  const [remainingStock, setRemainingStock] = useState(
    material?.remainingStock?.toString() ?? '',
  )
  const [department, setDepartment] = useState(material?.department ?? '')

  const [deletedIds, setDeletedIds] = useState<string[]>([])
  const [newImages, setNewImages] = useState<
    { type: CertificateType; base64: string }[]
  >([])

  const [errors, setErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)

  const [toastVisible, setToastVisible] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success')

  const [historyExpanded, setHistoryExpanded] = useState(false)
  const [timelineExpanded, setTimelineExpanded] = useState(false)

  const [viewerOpen, setViewerOpen] = useState(false)
  const [viewerCerts, setViewerCerts] = useState<Certificate[]>([])
  const [viewerIndex, setViewerIndex] = useState(0)

  const showToast = (
    message: string,
    type: 'success' | 'error' | 'info' = 'success',
  ) => {
    setToastMessage(message)
    setToastType(type)
    setToastVisible(true)
  }

  const handleImageSelect = useCallback(
    async (type: CertificateType, e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      try {
        const base64 = await fileToBase64(file)
        setNewImages((prev) => {
          const filtered = prev.filter((p) => p.type !== type)
          return [...filtered, { type, base64 }]
        })
      } catch {
        // ignore
      }
      e.target.value = ''
    },
    [],
  )

  const getVisibleCert = useCallback(
    (type: CertificateType) => {
      const newImg = newImages.find((p) => p.type === type)
      if (newImg) return { type: 'new' as const, base64: newImg.base64 }
      const existing = materialCerts.find(
        (c) => c.type === type && !c.archived,
      )
      if (existing && !deletedIds.includes(existing.id))
        return {
          type: 'existing' as const,
          id: existing.id,
          base64: existing.imageUrl,
        }
      return null
    },
    [newImages, materialCerts, deletedIds],
  )

  const handleDeleteCert = useCallback(
    (type: CertificateType) => {
      const existing = materialCerts.find((c) => c.type === type)
      if (existing) {
        setDeletedIds((prev) =>
          prev.includes(existing.id) ? prev : [...prev, existing.id],
        )
      }
      setNewImages((prev) => prev.filter((p) => p.type !== type))
    },
    [materialCerts],
  )

  const validate = useCallback((): FormErrors => {
    const e: FormErrors = {}
    if (!name.trim()) e.name = '请填写材料名称'
    if (!expireDate) e.expireDate = '请选择到期日'
    else if (Number.isNaN(new Date(expireDate).getTime()))
      e.expireDate = '日期格式无效'
    if (!batchNo.trim()) e.batchNo = '请填写批号'
    if (remainingStock === '' || remainingStock == null)
      e.remainingStock = '请填写库存'
    else {
      const n = Number(remainingStock)
      if (Number.isNaN(n) || n < 0) e.remainingStock = '库存必须是非负数字'
    }
    return e
  }, [name, expireDate, batchNo, remainingStock])

  const handleSave = useCallback(async () => {
    const v = validate()
    if (Object.keys(v).length > 0) {
      setErrors(v)
      return
    }
    setErrors({})
    setSaving(true)

    try {
      const updates = {
        name: name.trim(),
        barcode: barcode.trim(),
        category,
        registrationNo: registrationNo.trim(),
        authLetterNo: authLetterNo.trim(),
        inspectionReportNo: inspectionReportNo.trim(),
        expireDate,
        batchNo: batchNo.trim(),
        remainingStock: Number(remainingStock),
        department: department.trim(),
      }
      const upserts = newImages.map((n) => ({
        type: n.type,
        imageBase64: n.base64,
      }))
      updateMaterialFull(id ?? '', updates, {
        upserts,
        deleteIds: deletedIds,
      })
      showToast('保存成功', 'success')
      setTimeout(() => {
        navigate(-1)
      }, 500)
    } finally {
      setSaving(false)
    }
  }, [
    validate,
    name,
    barcode,
    category,
    registrationNo,
    authLetterNo,
    inspectionReportNo,
    expireDate,
    batchNo,
    remainingStock,
    department,
    newImages,
    updateMaterialFull,
    id,
    deletedIds,
    navigate,
  ])

  const certHistoryByType = useMemo(() => {
    const grouped: Record<CertificateType, Certificate[]> = {
      registration: [],
      authorization: [],
      inspection: [],
    }
    materialCerts.forEach((cert) => {
      grouped[cert.type].push(cert)
    })
    Object.keys(grouped).forEach((key) => {
      grouped[key as CertificateType].sort((a, b) => b.version - a.version)
    })
    return grouped
  }, [materialCerts])

  const hasAnyCerts = materialCerts.length > 0

  const renewLogs = useMemo(() => {
    const filteredActions: OperationAction[] = ['renew', 'replace', 'photo_upload']
    return materialLogs
      .filter((l) => filteredActions.includes(l.action))
      .sort(
        (a, b) =>
          new Date(b.operatedAt).getTime() - new Date(a.operatedAt).getTime(),
      )
  }, [materialLogs])

  const openViewer = (certs: Certificate[], index: number) => {
    setViewerCerts(certs)
    setViewerIndex(index)
    setViewerOpen(true)
  }

  const closeViewer = () => setViewerOpen(false)

  const navigateViewer = (delta: number) => {
    setViewerIndex((prev) =>
      Math.max(0, Math.min(viewerCerts.length - 1, prev + delta)),
    )
  }

  const getOperatorForCert = (cert: Certificate): string => {
    const uploadLog = materialLogs.find(
      (l) =>
        l.action === 'photo_upload' &&
        l.detail.includes(CERT_TYPE_LABELS[cert.type]) &&
        new Date(l.operatedAt).getTime() <=
          new Date(cert.uploadedAt).getTime() + 1000,
    )
    return uploadLog?.operator || operator
  }

  if (!material) {
    return (
      <div className="mx-auto max-w-md pb-28">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 bg-white">
          <button
            onClick={() => navigate(-1)}
            className="p-1.5 -ml-1.5 rounded-lg active:bg-gray-100"
          >
            <ArrowLeft className="h-5 w-5 text-gray-700" />
          </button>
          <h1 className="text-base font-semibold text-gray-900">材料详情</h1>
        </div>
        <div className="flex flex-col items-center justify-center py-24 text-gray-400">
          <AlertCircle className="mb-3 h-12 w-12" />
          <p className="text-sm">材料不存在</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white active:bg-indigo-600"
          >
            返回
          </button>
        </div>
      </div>
    )
  }

  const days = daysBetween(material.expireDate)
  const urgency = getUrgencyLevel(material.expireDate)
  const statusLabel = STATUS_LABELS[material.status]

  return (
    <div className="mx-auto max-w-md pb-28">
      <Toast
        message={toastMessage}
        type={toastType}
        visible={toastVisible}
        onClose={() => setToastVisible(false)}
      />

      <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-white/95 backdrop-blur">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-1.5 -ml-1.5 rounded-lg active:bg-gray-100"
          >
            <ArrowLeft className="h-5 w-5 text-gray-700" />
          </button>
          <h1 className="text-base font-semibold text-gray-900">材料详情</h1>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-indigo-600 active:bg-indigo-50 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          保存
        </button>
      </div>

      <div className="mx-4 mt-3 flex flex-wrap items-center gap-2">
        <span
          className={cn(
            'inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium',
            URGENCY_PILL[urgency],
          )}
        >
          {formatDaysLabel(days)}
        </span>
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-600">
          {statusLabel}
        </span>
      </div>

      <div className="mx-4 mt-3 rounded-lg bg-gray-50 p-3">
        <div className="flex flex-col gap-3">
          <Field label="材料名称" required error={errors.name}>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (errors.name)
                  setErrors((prev) => ({ ...prev, name: undefined }))
              }}
              className={inputClass(!!errors.name)}
              placeholder="请输入材料名称"
            />
          </Field>
          <Field label="条码">
            <input
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              className={inputClass()}
              placeholder="请输入条码"
            />
          </Field>
          <Field label="材料分类">
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as MaterialCategory)
              }
              className={inputClass()}
            >
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="到期日" required error={errors.expireDate}>
            <input
              type="date"
              value={expireDate}
              onChange={(e) => {
                setExpireDate(e.target.value)
                if (errors.expireDate)
                  setErrors((prev) => ({ ...prev, expireDate: undefined }))
              }}
              className={inputClass(!!errors.expireDate)}
            />
          </Field>
          <Field label="批号" required error={errors.batchNo}>
            <input
              type="text"
              value={batchNo}
              onChange={(e) => {
                setBatchNo(e.target.value)
                if (errors.batchNo)
                  setErrors((prev) => ({ ...prev, batchNo: undefined }))
              }}
              className={inputClass(!!errors.batchNo)}
              placeholder="请输入批号"
            />
          </Field>
          <Field label="剩余库存" required error={errors.remainingStock}>
            <input
              type="number"
              min="0"
              step="1"
              value={remainingStock}
              onChange={(e) => {
                setRemainingStock(e.target.value)
                if (errors.remainingStock)
                  setErrors((prev) => ({
                    ...prev,
                    remainingStock: undefined,
                  }))
              }}
              className={inputClass(!!errors.remainingStock)}
              placeholder="请输入库存数量（≥0）"
            />
          </Field>
          <Field label="使用科室">
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className={inputClass()}
              placeholder="请输入使用科室"
            />
          </Field>
          <Field label="注册证号">
            <input
              type="text"
              value={registrationNo}
              onChange={(e) => setRegistrationNo(e.target.value)}
              className={inputClass()}
              placeholder="请输入注册证号"
            />
          </Field>
          <Field label="授权书编号">
            <input
              type="text"
              value={authLetterNo}
              onChange={(e) => setAuthLetterNo(e.target.value)}
              className={inputClass()}
              placeholder="请输入授权书编号"
            />
          </Field>
          <Field label="检测报告编号">
            <input
              type="text"
              value={inspectionReportNo}
              onChange={(e) => setInspectionReportNo(e.target.value)}
              className={inputClass()}
              placeholder="请输入检测报告编号"
            />
          </Field>
        </div>
      </div>

      <div className="mx-4 mt-3 rounded-lg bg-gray-50 p-3">
        <p className="mb-3 text-xs font-medium text-gray-500">证照文件</p>
        <div className="grid grid-cols-3 gap-2">
          {certTypes.map((type) => {
            const cert = getVisibleCert(type)
            return (
              <div key={type}>
                <input
                  ref={(el) => {
                    fileInputRefs.current[type] = el
                  }}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageSelect(type, e)}
                />
                {cert ? (
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-gray-200 bg-white">
                    <img
                      src={cert.base64}
                      alt={CERT_TYPE_LABELS[type]}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleDeleteCert(type)}
                      className="absolute right-1 top-1 rounded-full bg-white/90 p-1 shadow-sm ring-1 ring-gray-200 active:bg-gray-100"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRefs.current[type]?.click()}
                    className="aspect-[3/4] w-full overflow-hidden rounded-lg border-2 border-dashed border-gray-300 bg-white flex flex-col items-center justify-center gap-0.5 active:bg-gray-50"
                  >
                    <Camera className="h-4 w-4 text-gray-400" />
                    <span className="text-[10px] text-gray-400">上传</span>
                    <Plus className="h-3 w-3 text-gray-400" />
                  </button>
                )}
                <p className="mt-1 text-center text-[10px] text-gray-500">
                  {CERT_TYPE_LABELS[type]}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      <div className="mx-4 mt-3 rounded-lg bg-gray-50 overflow-hidden">
        <button
          onClick={() => setHistoryExpanded(!historyExpanded)}
          className="flex w-full items-center justify-between px-3 py-2.5 active:bg-gray-100"
        >
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-gray-500" />
            <span className="text-xs font-medium text-gray-700">
              证照历史版本
            </span>
          </div>
          {historyExpanded ? (
            <ChevronUp className="h-4 w-4 text-gray-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-400" />
          )}
        </button>

        {historyExpanded && (
          <div className="border-t border-gray-100 px-3 py-3 space-y-4">
            {!hasAnyCerts ? (
              <div className="flex flex-col items-center justify-center py-4 text-gray-400">
                <FileText className="mb-2 h-8 w-8" />
                <p className="text-xs">暂无证照记录</p>
              </div>
            ) : (
              certTypes.map((type) => {
                const certs = certHistoryByType[type]
                if (certs.length === 0) return null
                return (
                  <div key={type} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="h-3.5 w-3.5 text-gray-400" />
                      <span className="text-xs font-medium text-gray-600">
                        {CERT_TYPE_LABELS[type]}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        共 {certs.length} 个版本
                      </span>
                    </div>
                    <div className="space-y-2">
                      {certs.map((cert, idx) => (
                        <button
                          key={cert.id}
                          onClick={() => openViewer(certs, idx)}
                          className="w-full flex items-center gap-3 rounded-lg bg-white p-2.5 text-left ring-1 ring-gray-200 active:bg-gray-50"
                        >
                          <img
                            src={cert.imageUrl}
                            alt={`${CERT_TYPE_LABELS[type]} V${cert.version}`}
                            className="h-16 w-12 shrink-0 rounded object-cover ring-1 ring-gray-200"
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-medium text-gray-700">
                                V{cert.version} · 批号: {cert.batchNo || '-'}
                              </span>
                              {cert.archived ? (
                                <span className="inline-flex shrink-0 items-center rounded-full bg-gray-100 px-1.5 py-0.5 text-[9px] font-medium text-gray-500">
                                  <Archive className="mr-0.5 h-2.5 w-2.5" />
                                  已归档
                                </span>
                              ) : (
                                <span className="inline-flex shrink-0 items-center rounded-full bg-green-50 px-1.5 py-0.5 text-[9px] font-medium text-green-600">
                                  <CheckCircle className="mr-0.5 h-2.5 w-2.5" />
                                  当前使用
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-gray-500">
                              到期日: {cert.expireDate || '-'}
                            </p>
                            <p className="text-[11px] text-gray-400">
                              上传时间:{' '}
                              {new Date(cert.uploadedAt).toLocaleString(
                                'zh-CN',
                              )}
                            </p>
                            <p className="text-[11px] text-gray-400">
                              操作人: {getOperatorForCert(cert)}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>

      <div className="mx-4 mt-3 mb-4 rounded-lg bg-gray-50 overflow-hidden">
        <button
          onClick={() => setTimelineExpanded(!timelineExpanded)}
          className="flex w-full items-center justify-between px-3 py-2.5 active:bg-gray-100"
        >
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-gray-500" />
            <span className="text-xs font-medium text-gray-700">
              续证交接记录
            </span>
          </div>
          {timelineExpanded ? (
            <ChevronUp className="h-4 w-4 text-gray-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-400" />
          )}
        </button>

        {timelineExpanded && (
          <div className="border-t border-gray-100 px-3 py-3">
            <OperationTimeline logs={renewLogs} />
          </div>
        )}
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="fixed bottom-16 left-1/2 z-10 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] py-3 text-sm font-medium text-white active:opacity-80 disabled:opacity-60"
      >
        <Save className="h-4 w-4" />
        {saving ? '保存中…' : '保存修改'}
      </button>

      {viewerOpen && viewerCerts.length > 0 && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm font-medium text-white">
              {CERT_TYPE_LABELS[viewerCerts[viewerIndex].type]}
            </span>
            <button onClick={closeViewer} className="text-white">
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center">
            {viewerIndex > 0 && (
              <button
                onClick={() => navigateViewer(-1)}
                className="absolute left-2 z-10 text-white/70 active:text-white"
              >
                <ChevronLeft className="h-8 w-8" />
              </button>
            )}

            <img
              src={viewerCerts[viewerIndex].imageUrl}
              alt={CERT_TYPE_LABELS[viewerCerts[viewerIndex].type]}
              className="max-h-[70vh] max-w-full rounded-lg object-contain"
            />

            {viewerIndex < viewerCerts.length - 1 && (
              <button
                onClick={() => navigateViewer(1)}
                className="absolute right-2 z-10 text-white/70 active:text-white"
              >
                <ChevronRight className="h-8 w-8" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-center py-2">
            <span className="text-xs text-white/50">
              {viewerIndex + 1} / {viewerCerts.length}
            </span>
          </div>

          <div className="flex justify-center pb-8">
            <span className="text-xs text-white/70">
              V{viewerCerts[viewerIndex].version}
              {viewerCerts[viewerIndex].batchNo
                ? ` · 批号: ${viewerCerts[viewerIndex].batchNo}`
                : ''}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
