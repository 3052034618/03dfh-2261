import { useState, useRef, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, ScanLine, Save, AlertCircle, X, Hand } from 'lucide-react'
import { Html5Qrcode } from 'html5-qrcode'
import { useStore, requestNotificationPermission } from '@/store/useStore'
import type { MaterialCategory, CertificateType } from '@/types'
import { CATEGORY_LABELS, CERT_TYPE_LABELS } from '@/types'
import { fileToBase64 } from '@/lib/utils'
import { cn } from '@/lib/utils'

type CertPhoto = { type: CertificateType; base64: string }

const certTypes: CertificateType[] = ['registration', 'authorization', 'inspection']

interface ScanPageState {
  cameraOpen: boolean
  scanning: boolean
  cameraError: string | null
  manualFallback: boolean
}

interface FormErrors {
  name?: string
  barcode?: string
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
    hasError ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100'
      : 'border-gray-200 focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100',
  )
}

export default function Scan() {
  const navigate = useNavigate()
  const addMaterial = useStore((s) => s.addMaterial)
  const addCertificate = useStore((s) => s.addCertificate)

  const scannerRef = useRef<HTMLDivElement | null>(null)
  const qrCodeScanner = useRef<Html5Qrcode | null>(null)
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({})

  const [camera, setCamera] = useState<ScanPageState>({
    cameraOpen: false,
    scanning: false,
    cameraError: null,
    manualFallback: false,
  })
  const [name, setName] = useState('')
  const [barcode, setBarcode] = useState('')
  const [category, setCategory] = useState<MaterialCategory>('injection')
  const [registrationNo, setRegistrationNo] = useState('')
  const [authLetterNo, setAuthLetterNo] = useState('')
  const [inspectionReportNo, setInspectionReportNo] = useState('')
  const [expireDate, setExpireDate] = useState('')
  const [batchNo, setBatchNo] = useState('')
  const [remainingStock, setRemainingStock] = useState('')
  const [department, setDepartment] = useState('')
  const [certPhotos, setCertPhotos] = useState<CertPhoto[]>([])
  const [errors, setErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    return () => {
      if (qrCodeScanner.current?.isScanning) {
        qrCodeScanner.current.stop().catch(() => undefined)
      }
    }
  }, [])

  const startCamera = useCallback(async () => {
    setCamera({
      cameraOpen: true,
      scanning: true,
      cameraError: null,
      manualFallback: false,
    })
    try {
      await new Promise((r) => setTimeout(r, 30))
      if (!scannerRef.current) throw new Error('scanner not mounted')
      if (!qrCodeScanner.current) {
        qrCodeScanner.current = new Html5Qrcode('qr-scanner')
      }
      await qrCodeScanner.current.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 280, height: 160 },
        },
        (decodedText) => {
          if (!decodedText) return
          setBarcode(decodedText)
          if (qrCodeScanner.current?.isScanning) {
            qrCodeScanner.current.stop().then(() => {
              setCamera((s) => ({ ...s, cameraOpen: false, scanning: false }))
            }).catch(() => undefined)
          } else {
            setCamera((s) => ({ ...s, cameraOpen: false, scanning: false }))
          }
        },
        () => undefined,
      )
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '摄像头不可用'
      setCamera({
        cameraOpen: false,
        scanning: false,
        cameraError: message,
        manualFallback: true,
      })
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (qrCodeScanner.current?.isScanning) {
      qrCodeScanner.current.stop().then(() => {
        setCamera((s) => ({ ...s, cameraOpen: false, scanning: false }))
      }).catch(() => {
        setCamera((s) => ({ ...s, cameraOpen: false, scanning: false }))
      })
    } else {
      setCamera((s) => ({ ...s, cameraOpen: false, scanning: false }))
    }
  }, [])

  const handleImageSelect = useCallback(
    async (type: CertificateType, e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      try {
        const base64 = await fileToBase64(file)
        setCertPhotos((prev) => {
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

  const getCertPhoto = useCallback(
    (type: CertificateType) => certPhotos.find((p) => p.type === type)?.base64,
    [certPhotos],
  )

  const validate = useCallback((): FormErrors => {
    const e: FormErrors = {}
    if (!name.trim()) e.name = '请填写材料名称'
    if (!barcode.trim()) e.barcode = '请扫码或填写条码'
    if (!expireDate) e.expireDate = '请选择到期日'
    else if (Number.isNaN(new Date(expireDate).getTime())) e.expireDate = '日期格式无效'
    if (!batchNo.trim()) e.batchNo = '请填写批号'
    if (remainingStock === '' || remainingStock == null)
      e.remainingStock = '请填写库存'
    else {
      const n = Number(remainingStock)
      if (Number.isNaN(n) || n < 0) e.remainingStock = '库存必须是非负数字'
    }
    return e
  }, [name, barcode, expireDate, batchNo, remainingStock])

  const handleSubmit = useCallback(async () => {
    const v = validate()
    if (Object.keys(v).length > 0) {
      setErrors(v)
      return
    }
    setErrors({})
    setSaving(true)

    try {
      await requestNotificationPermission()
      const id = addMaterial({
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
        status: 'pending',
      })
      certPhotos.forEach((p) => {
        addCertificate(id, p.type, p.base64)
      })
      navigate('/')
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
    certPhotos,
    addMaterial,
    addCertificate,
    navigate,
  ])

  const isToday = camera.cameraOpen

  return (
    <div className="mx-auto max-w-md px-4 pt-4 pb-28">
      <div className="relative overflow-hidden rounded-xl bg-gray-900" style={{ height: isToday ? 340 : 200 }}>
        <div ref={scannerRef}>
          {camera.cameraOpen ? (
            <div id="qr-scanner" className="h-full w-full" />
          ) : (
            <div className="flex h-full items-center justify-center">
              <div className="relative h-36 w-56 overflow-hidden rounded-lg border-2 border-indigo-400/50">
                <div className="absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-indigo-400" />
                <div className="absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-indigo-400" />
                <div className="absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-indigo-400" />
                <div className="absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-indigo-400" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <ScanLine className="h-8 w-8 text-indigo-300/60" />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-gray-900/95 to-transparent p-3">
          {camera.cameraError && !camera.cameraOpen && (
            <p className="mb-2 text-center text-xs text-orange-300">
              摄像头不可用：{camera.cameraError}，请手动输入条码
            </p>
          )}
          <p className="mb-2 text-center text-xs text-gray-300">
            {camera.scanning ? '对准条码扫描中…' : camera.manualFallback ? '手动输入条码或点击重试扫码' : '将条码对准扫描框'}
          </p>
          <div className="flex gap-2">
            {!camera.cameraOpen ? (
              <button
                onClick={startCamera}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-500 py-2 text-sm font-medium text-white active:bg-indigo-600"
              >
                <ScanLine className="h-4 w-4" />
                扫描条码
              </button>
            ) : (
              <button
                onClick={stopCamera}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-500 py-2 text-sm font-medium text-white active:bg-red-600"
              >
                <X className="h-4 w-4" />
                停止扫描
              </button>
            )}
            {!camera.cameraOpen && (
              <button
                onClick={() => setCamera((s) => ({ ...s, manualFallback: true }))}
                className="flex items-center justify-center gap-1 rounded-lg bg-gray-700 px-3 py-2 text-xs font-medium text-white active:bg-gray-800"
              >
                <Hand className="h-3.5 w-3.5" />
                手填
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-lg bg-gray-50 p-3">
        <div className="flex flex-col gap-3">
          <Field label="材料名称" required error={errors.name}>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }))
              }}
              className={inputClass(!!errors.name)}
              placeholder="请输入材料名称"
            />
          </Field>
          <Field label="条码编号" required error={errors.barcode}>
            <input
              type="text"
              value={barcode}
              onChange={(e) => {
                setBarcode(e.target.value)
                if (errors.barcode) setErrors((prev) => ({ ...prev, barcode: undefined }))
              }}
              className={inputClass(!!errors.barcode)}
              placeholder="扫码自动填入或手动输入"
            />
          </Field>
          <Field label="材料分类">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MaterialCategory)}
              className={inputClass()}
            >
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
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
                if (errors.batchNo) setErrors((prev) => ({ ...prev, batchNo: undefined }))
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
                  setErrors((prev) => ({ ...prev, remainingStock: undefined }))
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
        </div>
      </div>

      <div className="mt-3 rounded-lg bg-gray-50 p-3">
        <p className="mb-3 text-xs font-medium text-gray-500">证照上传</p>
        <div className="grid grid-cols-3 gap-2">
          {certTypes.map((type) => {
            const photoUrl = getCertPhoto(type)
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
                <button
                  type="button"
                  onClick={() => fileInputRefs.current[type]?.click()}
                  className="aspect-[3/4] w-full overflow-hidden rounded-lg border-2 border-dashed border-gray-300 bg-white flex flex-col items-center justify-center gap-1 active:bg-gray-50"
                >
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={CERT_TYPE_LABELS[type]}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      <Camera className="h-5 w-5 text-gray-400" />
                      <span className="text-[10px] text-gray-400">
                        {CERT_TYPE_LABELS[type]}
                      </span>
                    </>
                  )}
                </button>
                <p className="mt-1 text-center text-[10px] text-gray-500">
                  {CERT_TYPE_LABELS[type]}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      <button
        onClick={handleSubmit}
        disabled={saving}
        className="fixed bottom-16 left-1/2 z-10 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] py-3 text-sm font-medium text-white active:opacity-80 disabled:opacity-60"
      >
        <Save className="h-4 w-4" />
        {saving ? '保存中…' : '保存档案'}
      </button>
    </div>
  )
}
