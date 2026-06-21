import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { daysBetween } from '@/lib/utils'
import type {
  Material,
  Certificate,
  OperationLog,
  AppNotification,
  MaterialCategory,
  MaterialStatus,
  OperationAction,
  UrgencyLevel,
  CertificateType,
  NotificationMilestone,
} from '@/types'
import { MILESTONE_LABELS, CATEGORY_LABELS, STATUS_LABELS } from '@/types'

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function dateOffsetStr(baseDateStr: string, offsetDays: number): string {
  const d = new Date(baseDateStr)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + offsetDays)
  return d.toISOString().split('T')[0]
}

function todayStr(): string {
  return new Date().toISOString().split('T')[0]
}

const CERT_TYPE_LABEL: Record<CertificateType, string> = {
  registration: '注册证',
  authorization: '授权书',
  inspection: '检测报告',
}

export function getUrgencyLevel(expireDate: string): UrgencyLevel {
  const days = daysBetween(expireDate)
  if (!Number.isFinite(days)) return 'green'
  if (days <= 3) return 'red'
  if (days <= 14) return 'yellow'
  return 'green'
}

export function isStockWarning(material: Material): boolean {
  const days = daysBetween(material.expireDate)
  return (
    Number.isFinite(days) &&
    days <= 14 &&
    days >= 0 &&
    material.remainingStock >= 10 &&
    material.status === 'pending'
  )
}

const MILESTONES: Array<{ milestone: NotificationMilestone; offset: number }> = [
  { milestone: 'day_14', offset: -14 },
  { milestone: 'day_3', offset: -3 },
  { milestone: 'day_0', offset: 0 },
]

function buildMilestoneNotificationsForMaterial(
  material: Omit<Material, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
): Array<Omit<AppNotification, 'id' | 'createdAt'>> {
  const days = daysBetween(material.expireDate)
  if (!Number.isFinite(days)) return []

  const result: Array<Omit<AppNotification, 'id' | 'createdAt'>> = []
  const today = todayStr()

  for (const m of MILESTONES) {
    const triggerDate = dateOffsetStr(material.expireDate, m.offset)
    const milestoneLabel = MILESTONE_LABELS[m.milestone]
    const daysLeft = daysBetween(triggerDate)
    if (!Number.isFinite(daysLeft)) continue

    // Don't schedule milestones that are already in the past unless the material was just
    // created and the milestone is today or future (we want visibility of scheduled ones
    // even if far in the future for the user to inspect upcoming alerts).
    const isPast = daysLeft < 0
    if (isPast) continue

    const isToday = daysLeft === 0
    const isFuture = daysLeft > 0
    const triggered = isToday

    let title = ''
    let content = ''
    if (m.milestone === 'day_0') {
      title = '⚠️ 证照今日到期'
      content = `${material.name} 的注册证今日到期 (${material.expireDate})，请立即处理`
    } else if (m.milestone === 'day_3') {
      title = '证照到期提醒（剩余 3 天）'
      content = `${material.name} 的注册证将于 ${material.expireDate} 到期，仅剩 3 天`
    } else {
      title = '证照到期提醒（剩余 14 天）'
      content = `${material.name} 的注册证将于 ${material.expireDate} 到期，剩余 14 天，请准备续证`
    }

    result.push({
      title: `${milestoneLabel} · ${title}`,
      content,
      materialId: material.id || '',
      read: false,
      triggerDate,
      triggered,
      milestone: m.milestone,
      deliveredSystem: false,
    })
    // Avoid unused warnings when future / past flags are used later.
    void isFuture
    void today
  }

  return result
}

function createSeedData(): {
  materials: Material[]
  certificates: Certificate[]
  logs: OperationLog[]
  notifications: AppNotification[]
} {
  const now = new Date()
  const fmt = (d: Date) => d.toISOString().split('T')[0]

  const materials: Material[] = [
    {
      id: 'm1',
      name: '玻尿酸填充剂 Ultra',
      barcode: '6901234567890',
      category: 'injection',
      registrationNo: '国械注准20243460123',
      authLetterNo: 'AUTH-2024-001',
      inspectionReportNo: 'RPT-2024-0891',
      expireDate: fmt(new Date(now.getTime() + 1 * 86400000)),
      batchNo: 'BH20240315',
      remainingStock: 25,
      department: '注射科',
      status: 'pending',
      createdAt: '2024-03-15T08:00:00Z',
      updatedAt: '2024-03-15T08:00:00Z',
    },
    {
      id: 'm2',
      name: '肉毒素 Type A',
      barcode: '6901234567891',
      category: 'injection',
      registrationNo: '国械注准20243460456',
      authLetterNo: 'AUTH-2024-002',
      inspectionReportNo: 'RPT-2024-0892',
      expireDate: fmt(new Date(now.getTime() + 2 * 86400000)),
      batchNo: 'BT20240420',
      remainingStock: 8,
      department: '注射科',
      status: 'pending',
      createdAt: '2024-04-20T08:00:00Z',
      updatedAt: '2024-04-20T08:00:00Z',
    },
    {
      id: 'm3',
      name: '医用冷敷贴',
      barcode: '6901234567892',
      category: 'device_dressing',
      registrationNo: '国械注准20243460789',
      authLetterNo: 'AUTH-2024-003',
      inspectionReportNo: 'RPT-2024-0893',
      expireDate: fmt(new Date(now.getTime() + 7 * 86400000)),
      batchNo: 'LF20240510',
      remainingStock: 50,
      department: '皮肤科',
      status: 'pending',
      createdAt: '2024-05-10T08:00:00Z',
      updatedAt: '2024-05-10T08:00:00Z',
    },
    {
      id: 'm4',
      name: '水光针',
      barcode: '6901234567893',
      category: 'injection',
      registrationNo: '国械注准20243460112',
      authLetterNo: 'AUTH-2024-004',
      inspectionReportNo: 'RPT-2024-0894',
      expireDate: fmt(new Date(now.getTime() + 10 * 86400000)),
      batchNo: 'SG20240601',
      remainingStock: 15,
      department: '注射科',
      status: 'pending',
      createdAt: '2024-06-01T08:00:00Z',
      updatedAt: '2024-06-01T08:00:00Z',
    },
    {
      id: 'm5',
      name: '一次性注射器 1ml',
      barcode: '6901234567894',
      category: 'disposable',
      registrationNo: '国械注准20243460345',
      authLetterNo: 'AUTH-2024-005',
      inspectionReportNo: 'RPT-2024-0895',
      expireDate: fmt(new Date(now.getTime() + 30 * 86400000)),
      batchNo: 'ZS20240715',
      remainingStock: 200,
      department: '全院',
      status: 'pending',
      createdAt: '2024-07-15T08:00:00Z',
      updatedAt: '2024-07-15T08:00:00Z',
    },
    {
      id: 'm6',
      name: '透明质酸钠凝胶',
      barcode: '6901234567895',
      category: 'injection',
      registrationNo: '国械注准20243460678',
      authLetterNo: 'AUTH-2024-006',
      inspectionReportNo: 'RPT-2024-0896',
      expireDate: fmt(new Date(now.getTime() + 60 * 86400000)),
      batchNo: 'TM20240801',
      remainingStock: 12,
      department: '整形科',
      status: 'pending',
      createdAt: '2024-08-01T08:00:00Z',
      updatedAt: '2024-08-01T08:00:00Z',
    },
    {
      id: 'm7',
      name: '医用水胶体敷料',
      barcode: '6901234567896',
      category: 'device_dressing',
      registrationNo: '国械注准20243460901',
      authLetterNo: 'AUTH-2024-007',
      inspectionReportNo: 'RPT-2024-0897',
      expireDate: fmt(new Date(now.getTime() + 5 * 86400000)),
      batchNo: 'SJ20240901',
      remainingStock: 35,
      department: '皮肤科',
      status: 'renewing',
      createdAt: '2024-09-01T08:00:00Z',
      updatedAt: '2024-09-01T08:00:00Z',
    },
    {
      id: 'm8',
      name: '一次性无菌手套',
      barcode: '6901234567897',
      category: 'disposable',
      registrationNo: '国械注准20243460234',
      authLetterNo: 'AUTH-2024-008',
      inspectionReportNo: 'RPT-2024-0898',
      expireDate: fmt(new Date(now.getTime() + 90 * 86400000)),
      batchNo: 'ZS20241001',
      remainingStock: 500,
      department: '全院',
      status: 'pending',
      createdAt: '2024-10-01T08:00:00Z',
      updatedAt: '2024-10-01T08:00:00Z',
    },
  ]

  const logs: OperationLog[] = [
    {
      id: 'l1',
      materialId: 'm7',
      action: 'renew',
      operator: '张库管',
      operatedAt: new Date(now.getTime() - 2 * 86400000).toISOString(),
      detail: '医用水胶体敷料：提交续证申请',
    },
    ...materials.slice(0, 4).map((m, i) => ({
      id: `seed-m-${i}`,
      materialId: m.id,
      action: 'create' as OperationAction,
      operator: '张库管',
      operatedAt: new Date(now.getTime() - (30 + i) * 86400000).toISOString(),
      detail: `${m.name}：创建档案`,
    })),
  ]

  const notifications: AppNotification[] = materials
    .flatMap((m) =>
      buildMilestoneNotificationsForMaterial(m).map((n) => ({
        ...n,
        id: genId(),
        createdAt: new Date().toISOString(),
      })),
    )
    .slice(0, 14)

  return { materials, certificates: [], logs, notifications }
}

function pushBrowserNotification(n: { id?: string; title: string; content: string }) {
  if (typeof window === 'undefined') return
  if (!('Notification' in window)) return
  if (Notification.permission !== 'granted') return
  try {
    new Notification(n.title, {
      body: n.content,
      icon: '/favicon.svg',
      tag: `med-${Date.now()}`,
    })
    if (n.id) {
      useStore.setState((s) => ({
        notifications: s.notifications.map((notif) =>
          notif.id === n.id ? { ...notif, deliveredSystem: true } : notif,
        ),
      }))
    }
  } catch {
    // ignore
  }
}

interface AppState {
  materials: Material[]
  certificates: Certificate[]
  logs: OperationLog[]
  notifications: AppNotification[]
  operator: string
  lastTriggerCheckDate: string

  addMaterial: (
    m: Omit<Material, 'id' | 'createdAt' | 'updatedAt'>,
  ) => string
  updateMaterial: (id: string, updates: Partial<Material>) => void
  updateMaterialFull: (
    id: string,
    updates: Partial<Material>,
    certChanges: {
      upserts?: Array<{ type: CertificateType; imageBase64: string; batchNo?: string; expireDate?: string }>
      deleteIds?: string[]
    },
  ) => void
  handleMaterialAction: (
    id: string,
    action: OperationAction,
    detail?: string,
  ) => void
  renewMaterial: (
    id: string,
    options: {
      newExpireDate: string
      newCertificates: Array<{ type: CertificateType; imageBase64: string }>
      newBatchNo?: string
      newRegistrationNo?: string
      newAuthLetterNo?: string
      newInspectionReportNo?: string
    },
  ) => void

  addCertificate: (
    mId: string,
    type: CertificateType,
    imageBase64: string,
    meta?: { batchNo?: string; expireDate?: string },
  ) => void
  deleteCertificate: (id: string) => void

  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void

  exportMonthlyReport: () => string
  exportNotificationsCsv: (filter: {
    monthKey?: string
    department?: string
    status?: string
    milestone?: NotificationMilestone
    unreadOnly?: boolean
    triggeredOnly?: boolean
    pendingOnly?: boolean
  }) => string

  triggerDueNotifications: (force?: boolean) => AppNotification[]

  getUrgencyStats: () => { red: number; yellow: number; green: number }
  getFilteredMaterials: (
    category?: MaterialCategory,
    urgency?: UrgencyLevel,
  ) => Material[]
  getTodayTodos: () => Material[]
  getStockWarnings: () => Material[]
  getAllDepartments: () => string[]
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => {
      const seed = createSeedData()

      return {
        materials: seed.materials,
        certificates: seed.certificates,
        logs: seed.logs,
        notifications: seed.notifications,
        operator: '张库管',
        lastTriggerCheckDate: '',

        addMaterial(m) {
          const id = genId()
          const now = new Date().toISOString()
          const material: Material = { ...m, id, createdAt: now, updatedAt: now }
          const builtNotifs = buildMilestoneNotificationsForMaterial(material).map(
            (n) => ({
              ...n,
              materialId: id,
              id: genId(),
              createdAt: now,
            }),
          )
          const dueNow = builtNotifs.filter((n) => n.triggered)
          set((s) => ({
            materials: [...s.materials, material],
            logs: [
              ...s.logs,
              {
                id: genId(),
                materialId: id,
                action: 'create',
                operator: s.operator,
                operatedAt: now,
                detail: `${m.name}：创建档案`,
              },
            ],
            notifications: [...builtNotifs, ...s.notifications],
          }))
          dueNow.forEach(pushBrowserNotification)
          return id
        },

        updateMaterial(id, updates) {
          set((s) => ({
            materials: s.materials.map((m) =>
              m.id === id
                ? { ...m, ...updates, updatedAt: new Date().toISOString() }
                : m,
            ),
          }))
        },

        handleMaterialAction(id, action, detail) {
          const statusMap: Partial<Record<OperationAction, MaterialStatus>> = {
            renew: 'renewing',
            replace: 'replaced',
            stop: 'stop_purchase',
            scrap: 'scrapped',
          }
          const now = new Date().toISOString()
          const material = get().materials.find((m) => m.id === id)
          if (!material) return
          const actionText =
            action === 'renew'
              ? '续证中'
              : action === 'replace'
                ? '已换证'
                : action === 'stop'
                  ? '停止采购'
                  : action === 'scrap'
                    ? '报废'
                    : '更新'
          const detailText = detail || `${material.name}：${actionText}`
          set((s) => ({
            materials: s.materials.map((m) =>
              m.id === id
                ? {
                    ...m,
                    status: statusMap[action] || m.status,
                    updatedAt: now,
                  }
                : m,
            ),
            logs: [
              ...s.logs,
              {
                id: genId(),
                materialId: id,
                action,
                operator: s.operator,
                operatedAt: now,
                detail: detailText,
              },
            ],
          }))
        },

        updateMaterialFull(id, updates, certChanges) {
          const now = new Date().toISOString()
          const prev = get().materials.find((m) => m.id === id)
          if (!prev) return
          const upserts = certChanges.upserts ?? []
          const deleteIds = certChanges.deleteIds ?? []

          set((s) => {
            const expireDateChanged = updates.expireDate && updates.expireDate !== prev.expireDate
            const newMaterial = { ...prev, ...updates, updatedAt: now }
            let newNotifications = s.notifications

            if (expireDateChanged) {
              const rebuilt = buildMilestoneNotificationsForMaterial(newMaterial).map((n) => ({
                ...n,
                materialId: id,
                id: genId(),
                createdAt: now,
              }))
              newNotifications = [
                ...rebuilt,
                ...s.notifications.filter((n) => n.materialId !== id),
              ]
            }

            const existingCertsForMaterial = s.certificates.filter((c) => c.materialId === id)

            const newCerts = [
              ...s.certificates.filter((c) => !deleteIds.includes(c.id)),
              ...upserts.map((u) => {
                const sameTypeCerts = existingCertsForMaterial.filter((c) => c.type === u.type)
                const maxVersion = sameTypeCerts.length > 0
                  ? Math.max(...sameTypeCerts.map((c) => c.version))
                  : 0
                return {
                  id: genId(),
                  materialId: id,
                  type: u.type,
                  imageUrl: u.imageBase64,
                  uploadedAt: now,
                  version: maxVersion + 1,
                  archived: false,
                  batchNo: u.batchNo ?? newMaterial.batchNo,
                  expireDate: u.expireDate ?? newMaterial.expireDate,
                }
              }),
            ]

            const changeLogParts: string[] = []
            if (updates.expireDate) changeLogParts.push(`到期日 ${prev.expireDate}→${updates.expireDate}`)
            if (updates.remainingStock != null && updates.remainingStock !== prev.remainingStock)
              changeLogParts.push(`库存 ${prev.remainingStock}→${updates.remainingStock}`)
            if (updates.batchNo != null && updates.batchNo !== prev.batchNo)
              changeLogParts.push(`批号 ${prev.batchNo}→${updates.batchNo}`)
            if (updates.department != null && updates.department !== prev.department)
              changeLogParts.push(`科室 ${prev.department}→${updates.department}`)
            if (upserts.length > 0)
              changeLogParts.push(`上传${upserts.length}份证照`)
            if (deleteIds.length > 0)
              changeLogParts.push(`删除${deleteIds.length}份证照`)

            const detail = changeLogParts.length
              ? `${prev.name}：${changeLogParts.join('，')}`
              : `${prev.name}：更新信息`

            return {
              materials: s.materials.map((m) => (m.id === id ? newMaterial : m)),
              certificates: newCerts,
              notifications: newNotifications,
              logs: [
                ...s.logs,
                {
                  id: genId(),
                  materialId: id,
                  action: 'update',
                  operator: s.operator,
                  operatedAt: now,
                  detail,
                },
              ],
            }
          })

          if (upserts.length > 0 || deleteIds.length > 0 || Object.keys(updates).length > 0) {
            const due = get()
              .notifications
              .filter((n) => n.materialId === id && n.triggered && daysBetween(n.triggerDate) <= 0)
            due.forEach(pushBrowserNotification)
          }
        },

        renewMaterial(id, options) {
          const now = new Date().toISOString()
          const prev = get().materials.find((m) => m.id === id)
          if (!prev) return

          set((s) => {
            const newMaterial = {
              ...prev,
              expireDate: options.newExpireDate,
              batchNo: options.newBatchNo ?? prev.batchNo,
              registrationNo: options.newRegistrationNo ?? prev.registrationNo,
              authLetterNo: options.newAuthLetterNo ?? prev.authLetterNo,
              inspectionReportNo: options.newInspectionReportNo ?? prev.inspectionReportNo,
              status: 'replaced' as MaterialStatus,
              updatedAt: now,
            }

            const rebuiltNotifications = buildMilestoneNotificationsForMaterial(newMaterial).map((n) => ({
              ...n,
              materialId: id,
              id: genId(),
              createdAt: now,
            }))

            const existingCertsForMaterial = s.certificates.filter((c) => c.materialId === id)

            const archivedCerts = s.certificates.map((c) => {
              if (c.materialId !== id) return c
              if (options.newCertificates.some((nc) => nc.type === c.type)) {
                return { ...c, archived: true }
              }
              return c
            })

            const newCerts = [
              ...archivedCerts,
              ...options.newCertificates.map((u) => {
                const sameTypeCerts = existingCertsForMaterial.filter((c) => c.type === u.type)
                const maxVersion = sameTypeCerts.length > 0
                  ? Math.max(...sameTypeCerts.map((c) => c.version))
                  : 0
                return {
                  id: genId(),
                  materialId: id,
                  type: u.type,
                  imageUrl: u.imageBase64,
                  uploadedAt: now,
                  version: maxVersion + 1,
                  archived: false,
                  batchNo: options.newBatchNo,
                  expireDate: options.newExpireDate,
                }
              }),
            ]

            return {
              materials: s.materials.map((m) => (m.id === id ? newMaterial : m)),
              certificates: newCerts,
              notifications: [
                ...rebuiltNotifications,
                ...s.notifications.filter((n) => n.materialId !== id),
              ],
              logs: [
                ...s.logs,
                {
                  id: genId(),
                  materialId: id,
                  action: 'renew',
                  operator: s.operator,
                  operatedAt: now,
                  detail: `${prev.name}：提交续证，旧证到期日${prev.expireDate}，新证到期日${options.newExpireDate}`,
                },
                {
                  id: genId(),
                  materialId: id,
                  action: 'replace',
                  operator: s.operator,
                  operatedAt: now,
                  detail: `${prev.name}：新证已换证完成，新批号${options.newBatchNo ?? prev.batchNo}`,
                },
                ...options.newCertificates.map((u) => ({
                  id: genId(),
                  materialId: id,
                  action: 'photo_upload' as OperationAction,
                  operator: s.operator,
                  operatedAt: now,
                  detail: `${prev.name}：上传${CERT_TYPE_LABEL[u.type]}（新证）`,
                })),
              ],
            }
          })
        },

        addCertificate(mId, type, imageBase64, meta) {
          const now = new Date().toISOString()
          const material = get().materials.find((m) => m.id === mId)
          const typeLabel = CERT_TYPE_LABEL[type]
          set((s) => ({
            certificates: [
              ...s.certificates,
              {
                id: genId(),
                materialId: mId,
                type,
                imageUrl: imageBase64,
                uploadedAt: now,
                version: 1,
                archived: false,
                batchNo: meta?.batchNo,
                expireDate: meta?.expireDate,
              },
            ],
            logs: [
              ...s.logs,
              {
                id: genId(),
                materialId: mId,
                action: 'photo_upload',
                operator: s.operator,
                operatedAt: now,
                detail: `${material?.name || '材料'}：上传${typeLabel}`,
              },
            ],
          }))
        },

        deleteCertificate(id) {
          const cert = get().certificates.find((c) => c.id === id)
          if (!cert) return
          const material = get().materials.find((m) => m.id === cert.materialId)
          const typeLabel = CERT_TYPE_LABEL[cert.type]
          const now = new Date().toISOString()
          set((s) => ({
            certificates: s.certificates.filter((c) => c.id !== id),
            logs: [
              ...s.logs,
              {
                id: genId(),
                materialId: cert.materialId,
                action: 'update',
                operator: s.operator,
                operatedAt: now,
                detail: `${material?.name || '材料'}：删除${typeLabel}`,
              },
            ],
          }))
        },

        markNotificationRead(id) {
          set((s) => ({
            notifications: s.notifications.map((n) =>
              n.id === id ? { ...n, read: true } : n,
            ),
          }))
        },

        markAllNotificationsRead() {
          set((s) => ({
            notifications: s.notifications.map((n) => ({ ...n, read: true })),
          }))
        },

        triggerDueNotifications(force) {
          const today = todayStr()
          const { notifications, lastTriggerCheckDate } = get()
          if (!force && lastTriggerCheckDate === today) return []

          const toTrigger: AppNotification[] = []
          const canPush = typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted'
          const updated = notifications.map((n) => {
            if (n.triggered) return n
            if (daysBetween(n.triggerDate) <= 0) {
              const triggered = { ...n, triggered: true, deliveredSystem: canPush ? true : n.deliveredSystem }
              toTrigger.push(triggered)
              return triggered
            }
            return n
          })

          set({
            notifications: updated,
            lastTriggerCheckDate: today,
          })

          toTrigger.forEach(pushBrowserNotification)
          return toTrigger
        },

        exportMonthlyReport() {
          const { materials, logs, notifications } = get()
          const header =
            '材料名称,条码,分类,注册证号,授权书号,检测报告号,到期日,剩余天数,状态,库存,科室,批号\n'
          const rows = materials
            .map((m) => {
              const days = daysBetween(m.expireDate)
              const daysText = Number.isFinite(days) ? String(days) : '无效'
              const statusLabel =
                m.status === 'pending'
                  ? '待处理'
                  : m.status === 'renewing'
                    ? '续证中'
                    : m.status === 'replaced'
                      ? '已换证'
                      : m.status === 'stop_purchase'
                        ? '停止采购'
                        : '报废'
              const categoryLabel =
                m.category === 'injection'
                  ? '注射类'
                  : m.category === 'device_dressing'
                    ? '械字号敷料'
                    : '一次性耗材'
              return [
                m.name,
                m.barcode,
                categoryLabel,
                m.registrationNo,
                m.authLetterNo,
                m.inspectionReportNo,
                m.expireDate,
                daysText,
                statusLabel,
                m.remainingStock,
                m.department,
                m.batchNo,
              ]
                .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
                .join(',')
            })
            .join('\n')
          const notifHeader =
            '\n\n提醒记录\n提醒节点,触发日期,对应材料,材料到期日,标题,是否已读,是否已触发,创建时间\n'
          const notifRows = notifications
            .map((n) => {
              const m = materials.find((mm) => mm.id === n.materialId)
              return [
                MILESTONE_LABELS[n.milestone] || n.milestone,
                n.triggerDate,
                m?.name || '',
                m?.expireDate || '',
                n.title,
                n.read ? '是' : '否',
                n.triggered ? '是' : '否',
                new Date(n.createdAt).toLocaleString('zh-CN'),
              ]
                .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
                .join(',')
            })
            .join('\n')
          const logHeader = '\n\n操作日志\n时间,材料名称,操作,操作者,详情\n'
          const actionLabelMap: Record<OperationAction, string> = {
            create: '创建档案',
            update: '更新信息',
            renew: '续证',
            replace: '换证',
            stop: '停止采购',
            scrap: '报废',
            photo_upload: '证照操作',
          }
          const logRows = logs
            .map((l) => {
              const m = materials.find((mm) => mm.id === l.materialId)
              return [
                new Date(l.operatedAt).toLocaleString('zh-CN'),
                m?.name || '',
                actionLabelMap[l.action] || l.action,
                l.operator,
                l.detail,
              ]
                .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
                .join(',')
            })
            .join('\n')
          return header + rows + notifHeader + notifRows + logHeader + logRows
        },

        exportNotificationsCsv(filter) {
          const { materials, notifications } = get()

          const filtered = notifications.filter((n) => {
            const m = materials.find((mm) => mm.id === n.materialId)

            if (filter.monthKey) {
              const triggerMonth = n.triggerDate.slice(0, 7)
              if (triggerMonth !== filter.monthKey) return false
            }

            if (filter.department && m) {
              if (m.department !== filter.department) return false
            }

            if (filter.status && m) {
              if (m.status !== filter.status) return false
            }

            if (filter.milestone) {
              if (n.milestone !== filter.milestone) return false
            }

            if (filter.unreadOnly) {
              if (n.read) return false
            }

            if (filter.triggeredOnly) {
              if (!n.triggered) return false
            }

            if (filter.pendingOnly && m) {
              if (m.status !== 'pending' && m.status !== 'renewing') return false
            }

            return true
          })

          const csvHeader = '触发日期,提醒节点,材料名称,材料分类,科室,到期日,状态,标题,是否已读,是否已触发,创建时间\n'

          const csvRows = filtered
            .map((n) => {
              const m = materials.find((mm) => mm.id === n.materialId)
              return [
                n.triggerDate,
                MILESTONE_LABELS[n.milestone] || n.milestone,
                m?.name || '',
                m ? CATEGORY_LABELS[m.category] : '',
                m?.department || '',
                m?.expireDate || '',
                m ? STATUS_LABELS[m.status] : '',
                n.title,
                n.read ? '是' : '否',
                n.triggered ? '是' : '否',
                new Date(n.createdAt).toLocaleString('zh-CN'),
              ]
                .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
                .join(',')
            })
            .join('\n')

          return csvHeader + csvRows
        },

        getUrgencyStats() {
          const { materials } = get()
          let red = 0,
            yellow = 0,
            green = 0
          materials.forEach((m) => {
            if (m.status !== 'pending' && m.status !== 'renewing') return
            const days = daysBetween(m.expireDate)
            if (!Number.isFinite(days)) return
            if (days < 0) return
            const level = getUrgencyLevel(m.expireDate)
            if (level === 'red') red++
            else if (level === 'yellow') yellow++
            else green++
          })
          return { red, yellow, green }
        },

        getFilteredMaterials(category, urgency) {
          const { materials } = get()
          return materials
            .filter((m) => {
              if (m.status === 'replaced' || m.status === 'scrapped') return false
              if (category && m.category !== category) return false
              if (urgency) {
                const level = getUrgencyLevel(m.expireDate)
                if (level !== urgency) return false
              }
              const days = daysBetween(m.expireDate)
              if (!Number.isFinite(days)) return false
              return true
            })
            .sort((a, b) => {
              const daysA = daysBetween(a.expireDate)
              const daysB = daysBetween(b.expireDate)
              if (!Number.isFinite(daysA)) return 1
              if (!Number.isFinite(daysB)) return -1
              return daysA - daysB
            })
        },

        getTodayTodos() {
          const { materials } = get()
          return materials
            .filter((m) => {
              if (m.status === 'replaced' || m.status === 'scrapped' || m.status === 'stop_purchase') return false
              const days = daysBetween(m.expireDate)
              if (!Number.isFinite(days)) return false
              return days <= 3
            })
            .sort((a, b) => daysBetween(a.expireDate) - daysBetween(b.expireDate))
        },

        getStockWarnings() {
          const { materials } = get()
          return materials.filter((m) => isStockWarning(m))
        },

        getAllDepartments() {
          const { materials } = get()
          const departments = new Set<string>()
          materials.forEach((m) => {
            if (m.department) {
              departments.add(m.department)
            }
          })
          return Array.from(departments).sort()
        },
      }
    },
    { name: 'med-material-store-v2' },
  ),
)

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined') return false
  if (!('Notification' in window)) return false

  function deliverPendingNotifications() {
    const state = useStore.getState()
    const pending = state.notifications.filter(
      (n) => n.triggered && !n.deliveredSystem,
    )
    if (pending.length === 0) return

    pending.forEach((n) => {
      pushBrowserNotification(n)
    })

    useStore.setState((s) => ({
      notifications: s.notifications.map((n) =>
        n.triggered && !n.deliveredSystem ? { ...n, deliveredSystem: true } : n,
      ),
    }))
  }

  if (Notification.permission === 'granted') {
    useStore.getState().triggerDueNotifications(true)
    deliverPendingNotifications()
    return true
  }
  if (Notification.permission === 'denied') return false
  try {
    const res = await Notification.requestPermission()
    if (res === 'granted') {
      setTimeout(() => {
        useStore.getState().triggerDueNotifications(true)
        deliverPendingNotifications()
      }, 100)
      return true
    }
    return false
  } catch {
    return false
  }
}
