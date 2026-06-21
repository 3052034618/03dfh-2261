export type MaterialCategory = 'injection' | 'device_dressing' | 'disposable'

export type MaterialStatus = 'pending' | 'renewing' | 'replaced' | 'stop_purchase' | 'scrapped'

export type CertificateType = 'registration' | 'authorization' | 'inspection'

export type OperationAction = 'create' | 'update' | 'renew' | 'replace' | 'stop' | 'scrap' | 'photo_upload'

export type UrgencyLevel = 'red' | 'yellow' | 'green'

export interface Material {
  id: string
  name: string
  barcode: string
  category: MaterialCategory
  registrationNo: string
  authLetterNo: string
  inspectionReportNo: string
  expireDate: string
  batchNo: string
  remainingStock: number
  department: string
  status: MaterialStatus
  createdAt: string
  updatedAt: string
}

export interface Certificate {
  id: string
  materialId: string
  type: CertificateType
  imageUrl: string
  uploadedAt: string
  batchNo?: string
  expireDate?: string
  version: number
  archived: boolean
}

export interface OperationLog {
  id: string
  materialId: string
  action: OperationAction
  operator: string
  operatedAt: string
  detail: string
}

export type NotificationMilestone = 'day_14' | 'day_3' | 'day_0'

export const MILESTONE_LABELS: Record<NotificationMilestone, string> = {
  day_14: '到期前14天',
  day_3: '到期前3天',
  day_0: '到期当天',
}

export interface AppNotification {
  id: string
  title: string
  content: string
  materialId: string
  read: boolean
  createdAt: string
  triggerDate: string
  triggered: boolean
  milestone: NotificationMilestone
  deliveredSystem: boolean
}

export const CATEGORY_LABELS: Record<MaterialCategory, string> = {
  injection: '注射类',
  device_dressing: '械字号敷料',
  disposable: '一次性耗材',
}

export const STATUS_LABELS: Record<MaterialStatus, string> = {
  pending: '待处理',
  renewing: '续证中',
  replaced: '已换证',
  stop_purchase: '停止采购',
  scrapped: '报废',
}

export const CERT_TYPE_LABELS: Record<CertificateType, string> = {
  registration: '注册证',
  authorization: '授权书',
  inspection: '检测报告',
}

export const ACTION_LABELS: Record<OperationAction, string> = {
  create: '创建档案',
  update: '更新信息',
  renew: '续证',
  replace: '换证',
  stop: '停止采购',
  scrap: '报废',
  photo_upload: '上传证照',
}
