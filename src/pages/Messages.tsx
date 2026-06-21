import { useState, useMemo } from 'react'
import { Bell, Download, CheckCheck, FileText, Clock, Circle, Calendar } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { ACTION_LABELS, MILESTONE_LABELS } from '@/types'
import type { AppNotification, OperationLog } from '@/types'
import { cn } from '@/lib/utils'

type TabKey = 'notifications' | 'logs'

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

  const materialMap = useMemo(
    () => new Map(materials.map((m) => [m.id, m.name])),
    [materials],
  )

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
          ]).map(({ key, label, badge }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                'relative flex-1 py-3 text-center text-sm font-medium transition-colors',
                tab === key ? 'text-indigo-600' : 'text-gray-500',
              )}
            >
              <span className="inline-flex items-center gap-1">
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
              materialName={materialMap.get(n.materialId)}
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
                  const materialName = materialMap.get(log.materialId) ?? '未知材料'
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
    </div>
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
