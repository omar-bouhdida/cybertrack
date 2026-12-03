import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from '@/components/layout/Sidebar'
import { Topbar } from '@/components/layout/Topbar'

export function AppLayout() {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-background text-foreground">
      {isMobileMenuOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
      <Sidebar
        isCollapsed={isCollapsed}
        isMobileMenuOpen={isMobileMenuOpen}
        onNavigate={() => setIsMobileMenuOpen(false)}
        onToggleSidebar={() => setIsCollapsed((current) => !current)}
      />
      <div
        className={`min-h-screen transition-[padding] duration-300 ${
          isCollapsed ? 'lg:pl-[88px]' : 'lg:pl-[264px]'
        }`}
      >
        <Topbar
          isCollapsed={isCollapsed}
          onToggleSidebar={() => setIsCollapsed((current) => !current)}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        />
        <main className="mx-auto w-full max-w-[1600px] px-4 pb-10 pt-7 sm:px-6 lg:px-9 lg:pt-9">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
