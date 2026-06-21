import { useLocation, useNavigate } from 'react-router-dom'
import { Home, ScanLine, Images, ClipboardList, Bell } from 'lucide-react'
import { cn } from '@/lib/utils'

const tabs = [
  { path: '/', label: '首页', icon: Home },
  { path: '/scan', label: '扫码', icon: ScanLine },
  { path: '/album', label: '相册', icon: Images },
  { path: '/todo', label: '待办', icon: ClipboardList },
  { path: '/messages', label: '消息', icon: Bell },
] as const

export default function BottomNav() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around h-14">
        {tabs.map((tab) => {
          const isActive = location.pathname === tab.path
          const Icon = tab.icon
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[44px]',
                isActive ? 'text-[#4F46E5]' : 'text-gray-400',
              )}
            >
              <Icon size={22} strokeWidth={isActive ? 2.2 : 1.8} />
              <span className="text-[10px] leading-tight">{tab.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
