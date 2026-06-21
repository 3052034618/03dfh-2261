import { useState, useRef } from 'react'
import { Image, Plus, X, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { CERT_TYPE_LABELS } from '@/types'
import type { Certificate, CertificateType } from '@/types'
import { fileToBase64 } from '@/lib/utils'
import ActionSheet from '@/components/ActionSheet'

export default function Album() {
  const certificates = useStore((s) => s.certificates)
  const materials = useStore((s) => s.materials)
  const addCertificate = useStore((s) => s.addCertificate)
  const deleteCertificate = useStore((s) => s.deleteCertificate)

  const [viewerOpen, setViewerOpen] = useState(false)
  const [viewerCerts, setViewerCerts] = useState<Certificate[]>([])
  const [viewerIndex, setViewerIndex] = useState(0)

  const [typePickerMatId, setTypePickerMatId] = useState<string | null>(null)
  const [pendingUpload, setPendingUpload] = useState<{ materialId: string; type: CertificateType } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const touchStartX = useRef(0)

  const grouped = materials
    .map((m) => ({ material: m, certs: certificates.filter((c) => c.materialId === m.id) }))
    .filter((g) => g.certs.length > 0)

  const openViewer = (certs: Certificate[], index: number) => {
    setViewerCerts(certs)
    setViewerIndex(index)
    setViewerOpen(true)
  }

  const closeViewer = () => setViewerOpen(false)

  const navigateViewer = (delta: number) => {
    setViewerIndex((prev) => Math.max(0, Math.min(viewerCerts.length - 1, prev + delta)))
  }

  const handlePlusClick = (materialId: string) => {
    setTypePickerMatId(materialId)
  }

  const handleTypeSelect = (type: CertificateType) => {
    if (!typePickerMatId) return
    setPendingUpload({ materialId: typePickerMatId, type })
    setTypePickerMatId(null)
    setTimeout(() => fileInputRef.current?.click(), 0)
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !pendingUpload) return
    try {
      const base64 = await fileToBase64(file)
      addCertificate(pendingUpload.materialId, pendingUpload.type, base64)
    } catch {
      // ignore
    }
    setPendingUpload(null)
    e.target.value = ''
  }

  const handleDelete = () => {
    const cert = viewerCerts[viewerIndex]
    if (!cert) return
    deleteCertificate(cert.id)
    const remaining = viewerCerts.filter((c) => c.id !== cert.id)
    if (remaining.length === 0) {
      closeViewer()
    } else {
      setViewerCerts(remaining)
      setViewerIndex((prev) => Math.min(prev, remaining.length - 1))
    }
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    const delta = e.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(delta) > 50) {
      navigateViewer(delta > 0 ? -1 : 1)
    }
  }

  if (certificates.length === 0) {
    return (
      <div className="mx-auto max-w-md pb-20">
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Image className="mb-3 h-12 w-12" />
          <p className="text-sm">暂无证照</p>
        </div>
      </div>
    )
  }

  const currentCert = viewerCerts[viewerIndex]

  const certTypes: CertificateType[] = ['registration', 'authorization', 'inspection']

  return (
    <div className="mx-auto max-w-md pb-20">
      {grouped.map(({ material, certs }) => (
        <div key={material.id} className="mb-6">
          <div className="flex items-center justify-between px-4 py-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-gray-800">{material.name}</h3>
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#4F46E5] px-1.5 text-[10px] font-bold text-white">
                {certs.length}
              </span>
            </div>
            <button
              onClick={() => handlePlusClick(material.id)}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-colors active:bg-gray-200"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 px-4">
            {certs.map((cert, idx) => (
              <button
                key={cert.id}
                onClick={() => openViewer(certs, idx)}
                className="relative aspect-[3/4] overflow-hidden rounded-lg"
              >
                <img
                  src={cert.imageUrl}
                  alt={CERT_TYPE_LABELS[cert.type]}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-1.5 pb-1 pt-5">
                  <span className="text-[10px] font-medium text-white">
                    {CERT_TYPE_LABELS[cert.type]}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      ))}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <ActionSheet
        title="选择证照类型"
        isOpen={typePickerMatId !== null}
        onClose={() => setTypePickerMatId(null)}
      >
        <div className="space-y-1">
          {certTypes.map((type) => (
            <button
              key={type}
              onClick={() => handleTypeSelect(type)}
              className="w-full rounded-lg px-4 py-3 text-left text-sm text-gray-700 transition-colors active:bg-gray-100"
            >
              {CERT_TYPE_LABELS[type]}
            </button>
          ))}
        </div>
      </ActionSheet>

      {viewerOpen && currentCert && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm font-medium text-white">
              {CERT_TYPE_LABELS[currentCert.type]}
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
              src={currentCert.imageUrl}
              alt={CERT_TYPE_LABELS[currentCert.type]}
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
            <button
              onClick={handleDelete}
              className="flex items-center gap-2 rounded-full bg-red-500/80 px-5 py-2.5 text-sm font-medium text-white transition-colors active:bg-red-600"
            >
              <Trash2 className="h-4 w-4" />
              删除
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
