import { useEffect } from 'react'
import { CheckCircle, XCircle, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ToastProps {
  message: string
  type?: 'success' | 'error' | 'info'
  visible: boolean
  onClose: () => void
}

const BORDER_COLORS: Record<'success' | 'error' | 'info', string> = {
  success: 'border-l-green-500',
  error: 'border-l-red-500',
  info: 'border-l-blue-500',
}

const ICON_COLORS: Record<'success' | 'error' | 'info', string> = {
  success: 'text-green-500',
  error: 'text-red-500',
  info: 'text-blue-500',
}

export default function Toast({
  message,
  type = 'success',
  visible,
  onClose,
}: ToastProps) {
  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => {
        onClose()
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [visible, onClose])

  const Icon = type === 'success' ? CheckCircle : type === 'error' ? XCircle : Info

  return (
    <div
      className={cn(
        'fixed left-1/2 top-4 z-50 -translate-x-1/2 transition-all duration-300 ease-out',
        visible
          ? 'translate-y-0 opacity-100'
          : '-translate-y-4 opacity-0 pointer-events-none',
      )}
    >
      <div
        className={cn(
          'flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 shadow-lg ring-1 ring-black/5 border-l-4',
          BORDER_COLORS[type],
        )}
      >
        <Icon className={cn('h-5 w-5 shrink-0', ICON_COLORS[type])} />
        <span className="text-sm font-medium text-gray-700">{message}</span>
      </div>
    </div>
  )
}
