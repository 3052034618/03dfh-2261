import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  Material,
  Certificate,
  OperationLog,
  AppNotification,
  MaterialCategory,
  MaterialStatus,
  OperationAction,
  UrgencyLevel,
} from '@/types'

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function daysUntil(dateStr: string): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const target = new Date(dateStr)
  target.setHours(0, 0, 0, 0)
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

export function getUrgencyLevel(expireDate: string): UrgencyLevel {
  const days = daysUntil(expireDate)
  if (days <= 3) return 'red'
  if (days <= 14) return 'yellow'
  return 'green'
}

export function isStockWarning(material: Material): boolean {
  const days = daysUntil(material.expireDate)
  return days <= 14 && material.remainingStock >= 10 && material.status === 'pending'
}

function createSeedData(): { materials: Material[]; certificates: Certificate[]; logs: OperationLog[]; notifications: AppNotification[] } {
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
      detail: '提交续证申请',
    },
  ]

  const notifications: AppNotification[] = materials
    .filter((m) => daysUntil(m.expireDate) <= 14)
    .map((m, i) => ({
      id: `n${i + 1}`,
      title: '证照到期提醒',
      content: `${m.name}的注册证将于${m.expireDate}到期，剩余${daysUntil(m.expireDate)}天`,
      materialId: m.id,
      read: i > 1,
      createdAt: new Date(now.getTime() - i * 3600000).toISOString(),
    }))

  return { materials, certificates: [], logs, notifications }
}

interface AppState {
  materials: Material[]
  certificates: Certificate[]
  logs: OperationLog[]
  notifications: AppNotification[]
  operator: string

  addMaterial: (m: Omit<Material, 'id' | 'createdAt' | 'updatedAt'>) => string
  updateMaterial: (id: string, updates: Partial<Material>) => void
  handleMaterialAction: (id: string, action: OperationAction, detail: string) => void

  addCertificate: (mId: string, type: Certificate['type'], imageUrl: string) => void
  deleteCertificate: (id: string) => void

  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void

  addNotification: (n: Omit<AppNotification, 'id' | 'createdAt'>) => void

  exportMonthlyReport: () => string

  getUrgencyStats: () => { red: number; yellow: number; green: number }
  getFilteredMaterials: (category?: MaterialCategory, urgency?: UrgencyLevel) => Material[]
  getTodayTodos: () => Material[]
  getStockWarnings: () => Material[]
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

        addMaterial(m) {
          const id = genId()
          const now = new Date().toISOString()
          const material: Material = { ...m, id, createdAt: now, updatedAt: now }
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
                detail: `创建${m.name}档案`,
              },
            ],
          }))
          return id
        },

        updateMaterial(id, updates) {
          set((s) => ({
            materials: s.materials.map((m) =>
              m.id === id ? { ...m, ...updates, updatedAt: new Date().toISOString() } : m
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
          set((s) => ({
            materials: s.materials.map((m) =>
              m.id === id
                ? { ...m, status: statusMap[action] || m.status, updatedAt: now }
                : m
            ),
            logs: [
              ...s.logs,
              {
                id: genId(),
                materialId: id,
                action,
                operator: s.operator,
                operatedAt: now,
                detail,
              },
            ],
          }))
        },

        addCertificate(mId, type, imageUrl) {
          const now = new Date().toISOString()
          set((s) => ({
            certificates: [
              ...s.certificates,
              { id: genId(), materialId: mId, type, imageUrl, uploadedAt: now },
            ],
            logs: [
              ...s.logs,
              {
                id: genId(),
                materialId: mId,
                action: 'photo_upload',
                operator: s.operator,
                operatedAt: now,
                detail: `上传${type === 'registration' ? '注册证' : type === 'authorization' ? '授权书' : '检测报告'}`,
              },
            ],
          }))
        },

        deleteCertificate(id) {
          set((s) => ({
            certificates: s.certificates.filter((c) => c.id !== id),
          }))
        },

        markNotificationRead(id) {
          set((s) => ({
            notifications: s.notifications.map((n) =>
              n.id === id ? { ...n, read: true } : n
            ),
          }))
        },

        markAllNotificationsRead() {
          set((s) => ({
            notifications: s.notifications.map((n) => ({ ...n, read: true })),
          }))
        },

        addNotification(n) {
          set((s) => ({
            notifications: [
              { ...n, id: genId(), createdAt: new Date().toISOString() },
              ...s.notifications,
            ],
          }))
        },

        exportMonthlyReport() {
          const { materials, logs } = get()
          const now = new Date()
          const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
          const header = '材料名称,注册证号,到期日,剩余天数,状态,库存,科室,批号\n'
          const rows = materials
            .map((m) => {
              const days = daysUntil(m.expireDate)
              const statusLabel = m.status === 'pending' ? '待处理' : m.status === 'renewing' ? '续证中' : m.status === 'replaced' ? '已换证' : m.status === 'stop_purchase' ? '停止采购' : '报废'
              return `${m.name},${m.registrationNo},${m.expireDate},${days},${statusLabel},${m.remainingStock},${m.department},${m.batchNo}`
            })
            .join('\n')
          const logHeader = '\n\n操作日志\n时间,材料,操作,操作者,详情\n'
          const logRows = logs
            .map((l) => {
              const m = materials.find((mm) => mm.id === l.materialId)
              const actionLabel = l.action === 'create' ? '创建' : l.action === 'update' ? '更新' : l.action === 'renew' ? '续证' : l.action === 'replace' ? '换证' : l.action === 'stop' ? '停止采购' : l.action === 'scrap' ? '报废' : '上传证照'
              return `${new Date(l.operatedAt).toLocaleString('zh-CN')},${m?.name || ''},${actionLabel},${l.operator},${l.detail}`
            })
            .join('\n')
          return header + rows + logHeader + logRows
        },

        getUrgencyStats() {
          const { materials } = get()
          let red = 0, yellow = 0, green = 0
          materials.forEach((m) => {
            if (m.status !== 'pending' && m.status !== 'renewing') return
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
              return true
            })
            .sort((a, b) => {
              const daysA = daysUntil(a.expireDate)
              const daysB = daysUntil(b.expireDate)
              return daysA - daysB
            })
        },

        getTodayTodos() {
          const { materials } = get()
          return materials
            .filter((m) => {
              if (m.status === 'replaced' || m.status === 'scrapped') return false
              const days = daysUntil(m.expireDate)
              return days <= 3
            })
            .sort((a, b) => daysUntil(a.expireDate) - daysUntil(b.expireDate))
        },

        getStockWarnings() {
          const { materials } = get()
          return materials.filter((m) => isStockWarning(m))
        },
      }
    },
    { name: 'med-material-store' }
  )
)
