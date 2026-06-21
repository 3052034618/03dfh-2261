import { useState, useMemo } from 'react'
import { Bell, Download, CheckCheck, FileText, Clock, Circle, Calendar, CalendarDays, ChevronLeft, ChevronRight, Building, Tag, AlertTriangle, Filter } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { ACTION_LABELS, MILESTONE_LABELS, STATUS_LABELS, CATEGORY_LABELS } from '@/types'
import type { AppNotification, OperationLog, NotificationMilestone, Material, MaterialStatus } from '@/types'
import { cn } from '@/lib/utils'

type TabKey = 'notifications' | 'logs' | 'calendar'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}小时前`
  const days = Math.floor(hours / 24)
  return `${days}天前`
}

function groupLogsByDate(logs: OperationLog[]): Record<string, OperationLog[]> {
  const groups: Record<string, OperationLog[]> = {}
  for (const log of logs) {
    const date = new Date(log.operatedAt).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
    ;(groups[date] ??= []).push(log)
  }
  return groups
}

function formatDateKey(d: Date): string {
  return d.toISOString().split('T')[0]
}

function getCalendarDays(year: number, month: number): Array<{ date: Date; inMonth: boolean }> {
  const firstDay = new Date(year, month, 1)
  const startDow = firstDay.getDay()
  const gridStart = new Date(firstDay)
  gridStart.setDate(1 - startDow)
  const days: Array<{ date: Date; inMonth: boolean }> = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart)
    d.setDate(gridStart.getDate() + i)
    days.push({ date: d, inMonth: d.getMonth() === month })
  }
  return days
}

function milestoneDotColor(milestone: NotificationMilestone): string {
  switch (milestone) {
    case 'day_0':
      return 'bg-red-500'
    case 'day_3':
      return 'bg-orange-500'
    default:
      return 'bg-slate-500'
  }
}

export default function Messages() {
  const [tab, setTab] = useState<TabKey>('notifications')

  const notifications = useStore((s) => s.notifications)
  const logs = useStore((s) => s.logs)
  const materials = useStore((s) => s.materials)
  const markNotificationRead = useStore((s) => s.markNotificationRead)
  const markAllNotificationsRead = useStore((s) => s.markAllNotificationsRead)
  const exportMonthlyReport = useStore((s) => s.exportMonthlyReport)

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  )

  const materialNameMap = useMemo(
    () => new Map(materials.map((m) => [m.id, m.name])),
    [materials],
  )

  const materialFullMap = useMemo(
    () => new Map(materials.map((m) => [m.id, m])),
    [materials],
  )

  const notificationsByDate = useMemo(() => {
    const map = new Map<string, AppNotification[]>()
    for (const n of notifications) {
      const arr = map.get(n.triggerDate) ?? []
      arr.push(n)
      map.set(n.triggerDate, arr)
    }
    return map
  }, [notifications])

  const sortedNotifications = useMemo(() => {
    return [...notifications].sort((a, b) => {
      if (a.triggerDate === b.triggerDate) {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      }
      return a.triggerDate < b.triggerDate ? -1 : 1
    })
  }, [notifications])

  const groupedLogs = useMemo(() => groupLogsByDate(logs), [logs])

  const handleExport = () => {
    const csv = exportMonthlyReport()
    const now = new Date()
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `材料证照检查表_${ym}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto max-w-md pb-20">
      <div className="sticky top-0 z-10 bg-white">
        <div className="relative flex border-b border-gray-200">
          {([
            { key: 'notifications' as TabKey, label: '通知', badge: unreadCount },
            { key: 'logs' as TabKey, label: '日志', badge: 0 },
            { key: 'calendar' as TabKey, label: '日历', badge: 0, icon: CalendarDays },
          ]).map(({ key, label, badge, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                'relative flex-1 py-3 text-center text-sm font-medium transition-colors',
                tab === key ? 'text-indigo-600' : 'text-gray-500',
              )}
            >
              <span className="inline-flex items-center gap-1">
                {Icon && <Icon className="h-4 w-4" />}
                {label}
                {badge > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                    {badge}
                  </span>
                )}
              </span>
              {tab === key && (
                <span className="absolute bottom-0 left-1/4 right-1/4 h-0.5 rounded-full bg-indigo-600" />
              )}
            </button>
          ))}
          {tab === 'notifications' && unreadCount > 0 && (
            <button
              onClick={markAllNotificationsRead}
              className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-0.5 text-xs text-indigo-500"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              全部已读
            </button>
          )}
        </div>
      </div>

      {tab === 'notifications' && (
        <div className="divide-y divide-gray-100">
          {sortedNotifications.map((n) => (
            <NotificationItem
              key={n.id}
              notification={n}
              materialName={materialNameMap.get(n.materialId)}
              onRead={markNotificationRead}
            />
          ))}
          {notifications.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <Bell className="mb-3 h-10 w-10" />
              <p className="text-sm">暂无通知</p>
            </div>
          )}
        </div>
      )}

      {tab === 'logs' && (
        <div className="px-4 pt-4">
          {Object.entries(groupedLogs).map(([date, entries]) => (
            <div key={date} className="mb-6">
              <div className="mb-2 flex items-center gap-2 text-xs font-medium text-gray-500">
                <Clock className="h-3.5 w-3.5" />
                {date}
              </div>
              <div className="relative ml-2 border-l-2 border-gray-200 pl-5">
                {entries.map((log, i) => {
                  const actionLabel = ACTION_LABELS[log.action]
                  const materialName = materialNameMap.get(log.materialId) ?? '未知材料'
                  const time = new Date(log.operatedAt).toLocaleTimeString('zh-CN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                  return (
                    <div key={log.id} className={cn('relative pb-5', i === entries.length - 1 && 'pb-0')}>
                      <span className="absolute -left-[25px] top-0.5 h-2.5 w-2.5 rounded-full border-2 border-indigo-400 bg-white" />
                      <div className="flex items-center gap-2 text-xs text-gray-400">
                        <span className="font-medium text-gray-600">{time}</span>
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-600">
                          {actionLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm font-medium text-gray-800">
                        {materialName}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {log.operator} · {log.detail}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
          {logs.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <FileText className="mb-3 h-10 w-10" />
              <p className="text-sm">暂无操作日志</p>
            </div>
          )}
        </div>
      )}

      {tab === 'calendar' && (
        <CalendarTab
          notificationsByDate={notificationsByDate}
          materialFullMap={materialFullMap}
          onMarkRead={markNotificationRead}
        />
      )}

      {tab !== 'calendar' && (
        <div className="fixed bottom-16 left-0 right-0 z-10 px-4">
          <div className="mx-auto max-w-md">
            <button
              onClick={handleExport}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#4F46E5] py-3 text-sm font-medium text-white active:opacity-80"
            >
              <Download className="h-4 w-4" />
              导出月度检查表
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function isInMonth(dateStr: string, year: number, month: number): boolean {
  const d = new Date(dateStr)
  return d.getFullYear() === year && d.getMonth() === month
}

function getStatusBadgeClass(status: MaterialStatus): string {
  switch (status) {
    case 'pending':
      return 'bg-yellow-50 text-yellow-700 border-yellow-200'
    case 'renewing':
      return 'bg-blue-50 text-blue-700 border-blue-200'
    case 'replaced':
      return 'bg-green-50 text-green-700 border-green-200'
    case 'stop_purchase':
      return 'bg-gray-100 text-gray-600 border-gray-200'
    case 'scrapped':
      return 'bg-red-50 text-red-700 border-red-200'
    default:
      return 'bg-gray-100 text-gray-600 border-gray-200'
  }
}

function CalendarTab({
  notificationsByDate,
  materialFullMap,
  onMarkRead,
}: {
  notificationsByDate: Map<string, AppNotification[]>
  materialFullMap: Map<string, Material>
  onMarkRead: (id: string) => void
}) {
  const today = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  }, [])
  const todayKey = formatDateKey(today)

  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  const [selectedDepartment, setSelectedDepartment] = useState<string>('all')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [selectedMilestone, setSelectedMilestone] = useState<string>('all')
  const [quickUnread, setQuickUnread] = useState(false)
  const [quickTriggered, setQuickTriggered] = useState(false)
  const [quickPending, setQuickPending] = useState(false)

  const calendarDays = useMemo(
    () => getCalendarDays(viewYear, viewMonth),
    [viewYear, viewMonth],
  )

  const allNotifications = useMemo(() => {
    return [...notificationsByDate.values()].flat()
  }, [notificationsByDate])

  const monthNotifications = useMemo(() => {
    return allNotifications.filter((n) => isInMonth(n.triggerDate, viewYear, viewMonth))
  }, [allNotifications, viewYear, viewMonth])

  const departments = useMemo(() => {
    const deptSet = new Set<string>()
    for (const m of materialFullMap.values()) {
      deptSet.add(m.department)
    }
    return Array.from(deptSet).sort()
  }, [materialFullMap])

  const stats = useMemo(() => {
    const total = monthNotifications.length
    let unread = 0
    let triggered = 0
    let pending = 0
    for (const n of monthNotifications) {
      if (!n.read) unread++
      if (n.triggered) triggered++
      const m = materialFullMap.get(n.materialId)
      if (m && (m.status === 'pending' || m.status === 'renewing')) pending++
    }
    return { total, unread, triggered, pending }
  }, [monthNotifications, materialFullMap])

  const filteredNotifications = useMemo(() => {
    let list: AppNotification[]

    if (selectedKey) {
      list = notificationsByDate.get(selectedKey) ?? []
    } else {
      list = monthNotifications.slice()
      list.sort((a, b) => (a.triggerDate < b.triggerDate ? -1 : 1))
    }

    if (selectedDepartment !== 'all') {
      list = list.filter((n) => {
        const m = materialFullMap.get(n.materialId)
        return m && m.department === selectedDepartment
      })
    }

    if (selectedStatus !== 'all') {
      list = list.filter((n) => {
        const m = materialFullMap.get(n.materialId)
        return m && m.status === selectedStatus
      })
    }

    if (selectedMilestone !== 'all') {
      list = list.filter((n) => n.milestone === selectedMilestone)
    }

    if (quickUnread) {
      list = list.filter((n) => !n.read)
    }
    if (quickTriggered) {
      list = list.filter((n) => n.triggered)
    }
    if (quickPending) {
      list = list.filter((n) => {
        const m = materialFullMap.get(n.materialId)
        return m && (m.status === 'pending' || m.status === 'renewing')
      })
    }

    return list
  }, [
    selectedKey,
    monthNotifications,
    notificationsByDate,
    selectedDepartment,
    selectedStatus,
    selectedMilestone,
    quickUnread,
    quickTriggered,
    quickPending,
    materialFullMap,
  ])

  const groupedForList = useMemo(() => {
    if (selectedKey) return null
    const groups = new Map<string, AppNotification[]>()
    for (const n of filteredNotifications) {
      const arr = groups.get(n.triggerDate) ?? []
      arr.push(n)
      groups.set(n.triggerDate, arr)
    }
    return groups
  }, [selectedKey, filteredNotifications])

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear(viewYear - 1)
      setViewMonth(11)
    } else {
      setViewMonth(viewMonth - 1)
    }
  }
  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear(viewYear + 1)
      setViewMonth(0)
    } else {
      setViewMonth(viewMonth + 1)
    }
  }

  const handleExport = () => {
    const headers = [
      '触发日期',
      '提醒节点',
      '材料名称',
      '材料分类',
      '科室',
      '到期日',
      '材料状态',
      '标题',
      '是否已读',
      '是否已触发',
      '创建时间',
    ]

    const rows = filteredNotifications.map((n) => {
      const m = materialFullMap.get(n.materialId)
      return [
        n.triggerDate,
        MILESTONE_LABELS[n.milestone] || n.milestone,
        m?.name || '',
        m ? CATEGORY_LABELS[m.category] || m.category : '',
        m?.department || '',
        m?.expireDate || '',
        m ? STATUS_LABELS[m.status] || m.status : '',
        n.title,
        n.read ? '是' : '否',
        n.triggered ? '是' : '否',
        new Date(n.createdAt).toLocaleString('zh-CN'),
      ]
    })

    const escapeCsv = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`
    const csvContent = [
      headers.map(escapeCsv).join(','),
      ...rows.map((row) => row.map(escapeCsv).join(',')),
    ].join('\n')

    const ym = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `证照提醒清单_${ym}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const statusOptions: Array<{ key: string; label: string }> = [
    { key: 'all', label: '全部' },
    ...Object.entries(STATUS_LABELS).map(([key, label]) => ({ key, label })),
  ]

  const milestoneOptions: Array<{ key: string; label: string }> = [
    { key: 'all', label: '全部' },
    ...Object.entries(MILESTONE_LABELS).map(([key, label]) => ({ key, label })),
  ]

  return (
    <div className="px-4 pt-4 pb-24">
      <div className="mb-3 flex items-center justify-between">
        <button
          onClick={prevMonth}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 active:bg-gray-100"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="text-sm font-semibold text-gray-800">
          {viewYear}年{viewMonth + 1}月
        </div>
        <button
          onClick={nextMonth}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 active:bg-gray-100"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1 text-center text-[11px] font-medium text-gray-400">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map(({ date, inMonth }, idx) => {
          const key = formatDateKey(date)
          const dayNotifs = notificationsByDate.get(key) ?? []
          const isToday = key === todayKey
          const isSelected = key === selectedKey
          const hasMilestones: Record<NotificationMilestone, boolean> = {
            day_0: false,
            day_3: false,
            day_14: false,
          }
          for (const n of dayNotifs) hasMilestones[n.milestone] = true

          return (
            <button
              key={idx}
              onClick={() => setSelectedKey(isSelected ? null : key)}
              className={cn(
                'relative flex aspect-square min-h-[36px] flex-col items-center justify-center rounded-lg text-sm transition-colors',
                !inMonth && 'text-gray-300',
                inMonth && !isSelected && !isToday && 'text-gray-700 active:bg-indigo-50',
                isSelected && 'bg-indigo-600 text-white',
                isToday && !isSelected && 'ring-2 ring-indigo-500',
              )}
            >
              <span className={cn('font-medium', isSelected ? 'text-white' : inMonth ? 'text-gray-800' : 'text-gray-300')}>
                {date.getDate()}
              </span>
              {dayNotifs.length > 0 && (
                <div className="mt-0.5 flex items-end gap-0.5">
                  {hasMilestones.day_0 && (
                    <span className={cn('h-1.5 w-1.5 rounded-full', isSelected ? 'bg-white' : milestoneDotColor('day_0'))} />
                  )}
                  {!hasMilestones.day_0 && hasMilestones.day_3 && (
                    <span className={cn('h-1.5 w-1.5 rounded-full', isSelected ? 'bg-white' : milestoneDotColor('day_3'))} />
                  )}
                  {!hasMilestones.day_0 && !hasMilestones.day_3 && hasMilestones.day_14 && (
                    <span className={cn('h-1.5 w-1.5 rounded-full', isSelected ? 'bg-white' : milestoneDotColor('day_14'))} />
                  )}
                  {dayNotifs.length > 1 && (
                    <span className={cn(
                      'ml-0.5 inline-flex h-3.5 min-w-[14px] items-center justify-center rounded-full px-1 text-[9px] font-bold',
                      isSelected ? 'bg-white text-indigo-600' : 'bg-indigo-100 text-indigo-700',
                    )}>
                      {dayNotifs.length}
                    </span>
                  )}
                </div>
              )}
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <div className="flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1">
          <CalendarDays className="h-3.5 w-3.5 text-indigo-600" />
          <span className="text-[11px] font-medium text-indigo-700">
            本月 {stats.total} 条
          </span>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1">
          <Bell className="h-3.5 w-3.5 text-blue-600" />
          <span className="text-[11px] font-medium text-blue-700">
            未读 {stats.unread}
          </span>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1">
          <AlertTriangle className="h-3.5 w-3.5 text-orange-600" />
          <span className="text-[11px] font-medium text-orange-700">
            已触发 {stats.triggered}
          </span>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-yellow-50 px-3 py-1">
          <Clock className="h-3.5 w-3.5 text-yellow-600" />
          <span className="text-[11px] font-medium text-yellow-700">
            待处理 {stats.pending}
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <div>
          <div className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-gray-500">
            <Building className="h-3 w-3" />
            科室筛选
          </div>
          <div className="-mx-4 overflow-x-auto px-4">
            <div className="flex gap-1.5 whitespace-nowrap pb-1">
              <button
                onClick={() => setSelectedDepartment('all')}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                  selectedDepartment === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-100 text-gray-600 active:bg-gray-200',
                )}
              >
                全部
              </button>
              {departments.map((dept) => (
                <button
                  key={dept}
                  onClick={() => setSelectedDepartment(dept)}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                    selectedDepartment === dept
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-600 active:bg-gray-200',
                  )}
                >
                  {dept}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-gray-500">
            <Tag className="h-3 w-3" />
            材料状态
          </div>
          <div className="-mx-4 overflow-x-auto px-4">
            <div className="flex gap-1.5 whitespace-nowrap pb-1">
              {statusOptions.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setSelectedStatus(key)}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                    selectedStatus === key
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-600 active:bg-gray-200',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-gray-500">
            <CalendarDays className="h-3 w-3" />
            提醒节点
          </div>
          <div className="-mx-4 overflow-x-auto px-4">
            <div className="flex gap-1.5 whitespace-nowrap pb-1">
              {milestoneOptions.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setSelectedMilestone(key)}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                    selectedMilestone === key
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-600 active:bg-gray-200',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-gray-500">
            <Filter className="h-3 w-3" />
            快速筛选
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setQuickUnread(!quickUnread)}
              className={cn(
                'flex flex-1 items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors',
                quickUnread
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-200 bg-white text-gray-600',
              )}
            >
              <span className="text-blue-500">●</span>
              未读
            </button>
            <button
              onClick={() => setQuickTriggered(!quickTriggered)}
              className={cn(
                'flex flex-1 items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors',
                quickTriggered
                  ? 'border-orange-500 bg-orange-50 text-orange-700'
                  : 'border-gray-200 bg-white text-gray-600',
              )}
            >
              <span className="text-orange-500">●</span>
              已触发
            </button>
            <button
              onClick={() => setQuickPending(!quickPending)}
              className={cn(
                'flex flex-1 items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors',
                quickPending
                  ? 'border-green-500 bg-green-50 text-green-700'
                  : 'border-gray-200 bg-white text-gray-600',
              )}
            >
              <span className="text-green-500">●</span>
              待处理
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4">
        {filteredNotifications.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <CalendarDays className="mb-3 h-10 w-10" />
            <p className="text-sm">
              {selectedKey ? '当天无符合条件的通知' : '暂无符合条件的通知'}
            </p>
          </div>
        )}

        {groupedForList &&
          [...groupedForList.entries()].map(([dateKey, arr]) => (
            <div key={dateKey} className="mb-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-medium text-gray-500">
                <Calendar className="h-3.5 w-3.5" />
                {dateKey}
                <span className="ml-1 rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500">
                  {arr.length}条
                </span>
              </div>
              <div className="space-y-2">
                {arr.map((n) => (
                  <CalendarNotificationItem
                    key={n.id}
                    notification={n}
                    material={materialFullMap.get(n.materialId)}
                    onRead={onMarkRead}
                  />
                ))}
              </div>
            </div>
          ))}

        {selectedKey && !groupedForList && (
          <div className="space-y-2">
            {filteredNotifications.map((n) => (
              <CalendarNotificationItem
                key={n.id}
                notification={n}
                material={materialFullMap.get(n.materialId)}
                onRead={onMarkRead}
              />
            ))}
          </div>
        )}
      </div>

      <div className="fixed bottom-16 left-0 right-0 z-10 px-4">
        <div className="mx-auto max-w-md">
          <button
            onClick={handleExport}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 text-sm font-medium text-white active:opacity-80"
          >
            <Download className="h-4 w-4" />
            导出当月筛选清单
          </button>
        </div>
      </div>
    </div>
  )
}

function CalendarNotificationItem({
  notification,
  material,
  onRead,
}: {
  notification: AppNotification
  material?: Material
  onRead: (id: string) => void
}) {
  const milestoneLabel = MILESTONE_LABELS[notification.milestone] ?? '提醒'
  const statusLabel = material ? STATUS_LABELS[material.status] ?? material.status : ''
  const milestoneClass =
    notification.milestone === 'day_0'
      ? 'bg-red-50 text-red-600'
      : notification.milestone === 'day_3'
        ? 'bg-orange-50 text-orange-600'
        : 'bg-slate-50 text-slate-600'

  return (
    <button
      onClick={() => !notification.read && onRead(notification.id)}
      className="flex w-full items-start gap-3 rounded-lg border border-gray-100 bg-white p-3 text-left shadow-sm active:bg-gray-50"
    >
      <Bell
        className={cn(
          'mt-0.5 h-5 w-5 shrink-0',
          notification.read ? 'text-gray-300' : notification.triggered ? 'text-orange-400' : 'text-gray-400',
        )}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={cn('text-sm font-medium', notification.read ? 'text-gray-500' : 'text-gray-900')}>
            {material?.name ?? '未知材料'}
          </span>
          <span className={cn('inline-flex items-center rounded px-1.5 py-0.5 text-[10px]', milestoneClass)}>
            {milestoneLabel}
          </span>
        </div>
        <p className={cn('mt-0.5 text-xs leading-relaxed', notification.read ? 'text-gray-400' : 'text-gray-600')}>
          {notification.title}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {material && (
            <span
              className={cn(
                'inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium',
                getStatusBadgeClass(material.status),
              )}
            >
              {statusLabel}
            </span>
          )}
          <span className="inline-flex items-center text-[11px] text-gray-400">
            {notification.triggered ? (
              <span className="text-orange-500">● 已触发</span>
            ) : (
              <span className="text-gray-400">○ 待触发</span>
            )}
          </span>
          {!notification.read && <span className="text-[11px] text-blue-500">未读</span>}
          {notification.read && <span className="text-[11px] text-gray-400">已读</span>}
        </div>
      </div>
      {!notification.read && (
        <Circle className="mt-1 h-2 w-2 shrink-0 fill-blue-500 text-blue-500" />
      )}
    </button>
  )
}

function NotificationItem({
  notification,
  materialName,
  onRead,
}: {
  notification: AppNotification
  materialName?: string
  onRead: (id: string) => void
}) {
  const { id, title, content, read, createdAt, triggerDate, triggered, milestone } = notification
  const milestoneLabel = MILESTONE_LABELS[milestone] ?? '提醒'

  return (
    <button
      onClick={() => !read && onRead(id)}
      className="flex w-full items-start gap-3 px-4 py-3 text-left active:bg-gray-50"
    >
      <Bell
        className={cn(
          'mt-0.5 h-5 w-5 shrink-0',
          read ? 'text-gray-300' : triggered ? 'text-orange-400' : 'text-gray-400',
        )}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={cn('text-sm font-medium', read ? 'text-gray-500' : 'text-gray-900')}>
            {title}
          </span>
          <span
            className={cn(
              'inline-flex items-center rounded px-1.5 py-0.5 text-[10px]',
              triggered
                ? 'bg-orange-50 text-orange-600'
                : 'bg-gray-100 text-gray-500',
            )}
          >
            {milestoneLabel}
          </span>
        </div>
        <p className={cn('mt-0.5 text-xs leading-relaxed', read ? 'text-gray-400' : 'text-gray-600')}>
          {content}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-400">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            触发日期：{triggerDate} {triggered ? '(已触发)' : '(待触发)'}
          </span>
          {materialName && <span>材料：{materialName}</span>}
          <span>{relativeTime(createdAt)}</span>
        </div>
      </div>
      {!read && (
        <Circle className="mt-1 h-2 w-2 shrink-0 fill-blue-500 text-blue-500" />
      )}
    </button>
  )
}
