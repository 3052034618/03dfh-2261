import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Home from '@/pages/Home'
import Scan from '@/pages/Scan'
import Album from '@/pages/Album'
import Todo from '@/pages/Todo'
import Messages from '@/pages/Messages'
import BottomNav from '@/components/BottomNav'
import { useStore, requestNotificationPermission } from '@/store/useStore'

function NotificationTrigger() {
  const triggerDue = useStore((s) => s.triggerDueNotifications)
  useEffect(() => {
    let timer: number | undefined
    const run = () => {
      triggerDue()
    }
    run()
    requestNotificationPermission()
    timer = window.setInterval(run, 60_000)
    return () => {
      if (timer) window.clearInterval(timer)
    }
  }, [triggerDue])
  return null
}

export default function App() {
  return (
    <Router>
      <NotificationTrigger />
      <div className="min-h-dvh bg-[#FAFBFC]">
        <div className="max-w-md mx-auto">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/scan" element={<Scan />} />
            <Route path="/album" element={<Album />} />
            <Route path="/todo" element={<Todo />} />
            <Route path="/messages" element={<Messages />} />
          </Routes>
        </div>
        <BottomNav />
      </div>
    </Router>
  )
}
