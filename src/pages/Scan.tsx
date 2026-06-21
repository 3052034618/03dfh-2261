import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, ScanLine, Save, Plus } from 'lucide-react'
import { useStore } from '@/store/useStore'
import type { MaterialCategory, CertificateType } from '@/types'
import { CATEGORY_LABELS, CERT_TYPE_LABELS } from '@/types'

type CertPhoto = { type: CertificateType; url: string }

const certTypes: CertificateType[] = ['registration', 'authorization', 'inspection']

function generateBarcode(): string {
  return '69' + Array.from({ length: 11 }, () => Math.floor(Math.random() * 10)).join('')
}

export default function Scan() {
  const navigate = useNavigate()
  const addMaterial = useStore((s) => s.addMaterial)
  const addCertificate = useStore((s) => s.addCertificate)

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
  const [scanning, setScanning] = useState(false)

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({})

  const handleScan = useCallback(() => {
    setScanning(true)
    setTimeout(() => {
      setBarcode(generateBarcode())
      setScanning(false)
    }, 1200)
  }, [])

  const handleImageSelect = useCallback((type: CertificateType, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setCertPhotos((prev) => {
      const filtered = prev.filter((p) => p.type !== type)
      return [...filtered, { type, url }]
    })
  }, [])

  const getCertPhoto = useCallback(
    (type: CertificateType) => certPhotos.find((p) => p.type === type)?.url,
    [certPhotos]
  )

  const handleSubmit = useCallback(() => {
    const id = addMaterial({
      name,
      barcode,
      category,
      registrationNo,
      authLetterNo,
      inspectionReportNo,
      expireDate,
      batchNo,
      remainingStock: Number(remainingStock) || 0,
      department,
      status: 'pending',
    })
    certPhotos.forEach((p) => {
      addCertificate(id, p.type, p.url)
    })
    navigate('/')
  }, [
    name, barcode, category, registrationNo, authLetterNo, inspectionReportNo,
    expireDate, batchNo, remainingStock, department, certPhotos,
    addMaterial, addCertificate, navigate,
  ])

  return (
    <div className="max-w-md mx-auto px-4 pt-4 pb-20">
      <div className="relative bg-gray-900 rounded-xl overflow-hidden mb-3" style={{ height: 200 }}>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-56 h-36 border-2 border-indigo-400/60 rounded-lg relative overflow-hidden">
            {scanning && (
              <div className="absolute left-0 right-0 h-0.5 bg-indigo-400 animate-scan-line shadow-[0_0_8px_2px_rgba(129,140,248,0.6)]" />
            )}
            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-indigo-400 rounded-tl" />
            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-indigo-400 rounded-tr" />
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-indigo-400 rounded-bl" />
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-indigo-400 rounded-br" />
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-gray-900/90 to-transparent p-3">
          <p className="text-gray-300 text-xs text-center mb-2">
            {scanning ? '正在扫描...' : '将条码对准扫描框'}
          </p>
          <button
            onClick={handleScan}
            disabled={scanning}
            className="w-full flex items-center justify-center gap-2 bg-indigo-500 text-white py-2 rounded-lg text-sm font-medium disabled:opacity-60"
          >
            <ScanLine className="w-4 h-4" />
            扫描条码
          </button>
        </div>
      </div>

      <div className="bg-gray-50 rounded-lg p-3 mb-3">
        <div className="flex flex-col gap-3">
          <Field label="材料名称">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
              placeholder="请输入材料名称"
            />
          </Field>
          <Field label="条码编号">
            <input
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              className="input-field"
              placeholder="扫码自动填入"
            />
          </Field>
          <Field label="材料分类">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MaterialCategory)}
              className="input-field"
            >
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </Field>
          <Field label="注册证号">
            <input
              type="text"
              value={registrationNo}
              onChange={(e) => setRegistrationNo(e.target.value)}
              className="input-field"
              placeholder="请输入注册证号"
            />
          </Field>
          <Field label="授权书编号">
            <input
              type="text"
              value={authLetterNo}
              onChange={(e) => setAuthLetterNo(e.target.value)}
              className="input-field"
              placeholder="请输入授权书编号"
            />
          </Field>
          <Field label="检测报告编号">
            <input
              type="text"
              value={inspectionReportNo}
              onChange={(e) => setInspectionReportNo(e.target.value)}
              className="input-field"
              placeholder="请输入检测报告编号"
            />
          </Field>
          <Field label="到期日">
            <input
              type="date"
              value={expireDate}
              onChange={(e) => setExpireDate(e.target.value)}
              className="input-field"
            />
          </Field>
          <Field label="批号">
            <input
              type="text"
              value={batchNo}
              onChange={(e) => setBatchNo(e.target.value)}
              className="input-field"
              placeholder="请输入批号"
            />
          </Field>
          <Field label="剩余库存">
            <input
              type="number"
              value={remainingStock}
              onChange={(e) => setRemainingStock(e.target.value)}
              className="input-field"
              placeholder="请输入库存数量"
              min="0"
            />
          </Field>
          <Field label="使用科室">
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="input-field"
              placeholder="请输入使用科室"
            />
          </Field>
        </div>
      </div>

      <div className="bg-gray-50 rounded-lg p-3 mb-3">
        <p className="text-xs font-medium text-gray-500 mb-3">证照上传</p>
        <div className="grid grid-cols-3 gap-2">
          {certTypes.map((type) => {
            const photoUrl = getCertPhoto(type)
            return (
              <div key={type}>
                <input
                  ref={(el) => { fileInputRefs.current[type] = el }}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageSelect(type, e)}
                />
                <button
                  type="button"
                  onClick={() => fileInputRefs.current[type]?.click()}
                  className="w-full aspect-[3/4] border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center gap-1 overflow-hidden bg-white"
                >
                  {photoUrl ? (
                    <img src={photoUrl} alt={CERT_TYPE_LABELS[type]} className="w-full h-full object-cover rounded-lg" />
                  ) : (
                    <>
                      <Camera className="w-5 h-5 text-gray-400" />
                      <span className="text-[10px] text-gray-400">{CERT_TYPE_LABELS[type]}</span>
                    </>
                  )}
                </button>
                <p className="text-[10px] text-gray-500 text-center mt-1">{CERT_TYPE_LABELS[type]}</p>
              </div>
            )
          })}
        </div>
      </div>

      <button
        onClick={handleSubmit}
        className="w-full flex items-center justify-center gap-2 bg-[#4F46E5] text-white py-3 rounded-lg text-sm font-medium active:opacity-80"
      >
        <Save className="w-4 h-4" />
        保存档案
      </button>

      <style>{`
        .input-field {
          width: 100%;
          padding: 6px 10px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          font-size: 14px;
          background: white;
          outline: none;
          transition: border-color 0.15s;
        }
        .input-field:focus {
          border-color: #4F46E5;
          box-shadow: 0 0 0 2px rgba(79,70,229,0.1);
        }
        @keyframes scan-line {
          0% { top: 0; }
          50% { top: calc(100% - 2px); }
          100% { top: 0; }
        }
        .animate-scan-line {
          animation: scan-line 1.8s ease-in-out infinite;
        }
      `}</style>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-500">{label}</label>
      {children}
    </div>
  )
}
