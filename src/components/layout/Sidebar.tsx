import { ChevronLeft, Command, Menu, ShieldCheck } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { navigationGroups, navigationItems } from '@/config/navigation'

interface SidebarProps {
  isCollapsed: boolean
  isMobileMenuOpen: boolean
  onNavigate: () => void
  onToggleSidebar: () => void
}

export function Sidebar({
  isCollapsed,
  isMobileMenuOpen,
  onNavigate,
  onToggleSidebar,
}: SidebarProps) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-white/[0.07] bg-sidebar transition-all duration-300 ${
        isCollapsed ? 'lg:w-[88px]' : 'lg:w-[264px]'
      } ${
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}
    >
      <div className="flex h-[76px] items-center gap-3 border-b border-white/[0.06] px-5">
        <div className="relative flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
          <ShieldCheck size={19} strokeWidth={2.2} />
          <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full border-2 border-sidebar bg-cyan" />
        </div>
        <div className={`min-w-0 flex-1 ${isCollapsed ? 'lg:hidden' : ''}`}>
          <p className="text-[15px] font-semibold tracking-[0.12em] text-white">
            CYBERTRACK
          </p>
          <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.17em] text-muted-foreground">
            Personal security OS
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigate}
          aria-label="Close navigation menu"
          className="rounded-lg p-2 text-muted-foreground hover:bg-white/[0.06] hover:text-white lg:hidden"
        >
          <Menu size={18} />
        </button>
      </div>

      <nav
        aria-label="Main navigation"
        className="scrollbar-none flex-1 space-y-6 overflow-y-auto px-3 py-6"
      >
        {navigationGroups.map((group) => {
          const items = navigationItems.filter((item) => item.group === group.id)
          return (
            <section key={group.id} aria-label={group.label}>
              <p
                className={`mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/65 ${
                  isCollapsed ? 'lg:hidden' : ''
                }`}
              >
                {group.label}
              </p>
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === '/'}
                      title={isCollapsed ? item.label : undefined}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `group relative flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-primary/[0.13] text-white'
                            : 'text-muted-foreground hover:bg-white/[0.045] hover:text-slate-100'
                        } ${isCollapsed ? 'lg:justify-center lg:px-0' : ''}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute bottom-2 left-0 top-2 w-[2px] rounded-r bg-primary shadow-[0_0_10px_rgba(230,57,85,0.8)]" />
                          )}
                          <Icon
                            size={17}
                            strokeWidth={1.8}
                            className={`shrink-0 ${
                              isActive
                                ? 'text-primary'
                                : 'text-slate-500 group-hover:text-slate-300'
                            }`}
                          />
                          <span className={isCollapsed ? 'lg:hidden' : ''}>
                            {item.label}
                          </span>
                        </>
                      )}
                    </NavLink>
                  )
                })}
              </div>
            </section>
          )
        })}
      </nav>

      <div className="border-t border-white/[0.06] p-3">
        <div
          className={`flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3 ${
            isCollapsed ? 'lg:justify-center lg:border-transparent lg:bg-transparent lg:p-0' : ''
          }`}
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-cyan/[0.1] text-cyan">
            <Command size={15} />
          </div>
          <div className={`min-w-0 ${isCollapsed ? 'lg:hidden' : ''}`}>
            <p className="text-xs font-medium text-slate-200">Personal workspace</p>
            <p className="mt-0.5 text-[10px] text-muted-foreground">
              Ready when you are
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={onToggleSidebar}
          className="mt-3 hidden w-full items-center justify-center rounded-lg py-2 text-muted-foreground transition hover:bg-white/[0.05] hover:text-white lg:flex"
        >
          <ChevronLeft
            size={16}
            className={`transition-transform ${isCollapsed ? 'rotate-180' : ''}`}
          />
          {!isCollapsed && (
            <span className="ml-2 text-[11px]">Collapse sidebar</span>
          )}
        </button>
      </div>
    </aside>
  )
}
