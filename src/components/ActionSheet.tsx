import { useEffect } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ActionSheetProps {
  title: string
  isOpen: boolean
  onClose: () => void
  children: React.ReactNode
}

export default function ActionSheet({ title, isOpen, onClose, children }: ActionSheetProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      <div
        className={cn(
          'relative w-full bg-white rounded-t-2xl',
          'animate-[slideUp_0.25s_ease-out]',
          'pb-[env(safe-area-inset-bottom)]',
        )}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <h3 className="text-base font-medium text-gray-900">{title}</h3>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-8 h-8 -mr-1 rounded-full hover:bg-gray-100 active:bg-gray-200 min-w-[44px] min-h-[44px]"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="px-4 py-3 max-h-[60vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  )
}
