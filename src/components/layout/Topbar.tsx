import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { navigationItems } from '@/config/navigation'

interface TopbarProps {
  isCollapsed: boolean
  onToggleSidebar: () => void
  onOpenMobileMenu: () => void
}

export function Topbar({
  isCollapsed,
  onToggleSidebar,
  onOpenMobileMenu,
}: TopbarProps) {
  const { pathname } = useLocation()
  const activePage =
    navigationItems.find(
      (item) =>
        item.path === pathname ||
        (item.path !== '/' && pathname.startsWith(`${item.path}/`)),
    ) ?? navigationItems[0]

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-white/[0.06] bg-background/90 px-4 backdrop-blur-xl sm:px-6 lg:px-9">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={onOpenMobileMenu}
          className="rounded-lg p-2 text-muted-foreground transition hover:bg-white/[0.06] hover:text-white lg:hidden"
        >
          <Menu size={19} />
        </button>
        <button
          type="button"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={onToggleSidebar}
          className="hidden rounded-lg p-2 text-muted-foreground transition hover:bg-white/[0.06] hover:text-white lg:block"
        >
          {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-slate-200">
            {activePage.label}
          </p>
          <p className="mt-0.5 hidden text-[10px] uppercase tracking-[0.13em] text-muted-foreground sm:block">
            Cybertrack <span className="px-1.5 text-slate-700">/</span>{' '}
            {activePage.group}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <div className="hidden items-center gap-2 border-r border-white/[0.08] pr-4 text-[11px] text-muted-foreground md:flex">
          <span className="size-1.5 rounded-full bg-cyan shadow-[0_0_8px_rgba(34,211,238,0.65)]" />
          Local workspace
        </div>
        <div className="flex items-center gap-2 rounded-lg py-1.5 pl-1.5 pr-1">
          <span className="flex size-8 items-center justify-center rounded-lg border border-purple/20 bg-purple/[0.12] text-[11px] font-semibold text-purple">
            CT
          </span>
          <span className="hidden text-[11px] font-medium text-slate-200 sm:block">
            My workspace
          </span>
        </div>
      </div>
    </header>
  )
}
