import { useRef, useEffect, useCallback } from 'react'
import {
  Home, Stethoscope, History, Info, User, UserCheck, ShieldCheck,
} from 'lucide-react'
import { navItems, type PageId } from '@/lib/constants'
import { cn } from '@/lib/utils'

const iconMap: Record<string, React.ElementType> = {
  home: Home,
  stethoscope: Stethoscope,
  history: History,
  info: Info,
  user: User,
  'user-check': UserCheck,
  'shield-check': ShieldCheck,
}

interface Props {
  activePage: PageId
  onNavigate: (page: PageId) => void
  isLoggedIn?: boolean
  isAdmin?: boolean
}

export default function SpatialDock({ activePage, onNavigate, isLoggedIn, isAdmin }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // 3D tilt effect on desktop
  useEffect(() => {
    const container = containerRef.current
    const menu = menuRef.current
    if (!container || !menu || window.innerWidth <= 768) return

    const onMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      const rotateX = ((y - rect.height / 2) / (rect.height / 2)) * -15
      const rotateY = ((x - rect.width / 2) / (rect.width / 2)) * 15
      menu.style.transform = `perspective(600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
    }
    const onLeave = () => {
      menu.style.transform = `perspective(600px) rotateX(0deg) rotateY(0deg)`
    }

    container.addEventListener('mousemove', onMove)
    container.addEventListener('mouseleave', onLeave)
    return () => {
      container.removeEventListener('mousemove', onMove)
      container.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  const handleClick = useCallback(
    (e: React.MouseEvent, pageId: PageId) => {
      e.preventDefault()
      onNavigate(pageId)
    },
    [onNavigate]
  )

  return (
    <nav
      ref={containerRef}
      className="h-[100px] flex justify-center items-center z-[100] pt-5
                 max-md:fixed max-md:bottom-5 max-md:top-auto max-md:w-full max-md:h-auto max-md:p-0 max-md:pointer-events-none"
    >
      <div
        ref={menuRef}
        className="flex gap-[15px] px-5 py-3 bg-white/[0.08] backdrop-blur-[20px] saturate-[180%]
                   rounded-dock border border-white/10 shadow-[0_15px_35px_rgba(0,0,0,0.2)]
                   transition-transform duration-[180ms] ease-out
                   max-md:pointer-events-auto max-md:mb-2.5"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {navItems
          .filter((item) => item.id !== 'history' || isAdmin)
          .map((item) => {
          const isActive = activePage === item.id
          const iconName = item.id === 'login' && isLoggedIn ? 'user-check' : item.icon
          const label = item.id === 'login' && isLoggedIn ? 'Profile' : item.label
          const Icon = iconMap[iconName] || User

          return (
            <button
              key={item.id}
              type="button"
              onClick={(e) => handleClick(e, item.id)}
              className={cn(
                'relative flex flex-col items-center justify-center w-[60px] h-[60px] rounded-2xl',
                'text-white/60 no-underline transition-all duration-[200ms]',
                'hover:text-white hover:bg-white/10 hover:-translate-y-[5px] hover:scale-110',
                isActive && 'text-accent-cyan bg-[rgba(34,211,238,0.15)] shadow-[0_0_20px_rgba(34,211,238,0.2)] -translate-y-2 scale-[1.15]'
              )}
            >
              <div className="dock-icon">
                <Icon className="w-6 h-6" strokeWidth={2} />
              </div>
              <span
                className={cn(
                  'text-[10px] mt-1 font-medium opacity-0 translate-y-[5px] transition-all duration-[200ms] max-md:hidden',
                  (isActive) && 'opacity-100 translate-y-0'
                )}
              >
                {label}
              </span>
            </button>
          )
        })}

        {/* Admin-only dock icon */}
        {isAdmin && (
          <>
            <div className="w-px h-8 bg-white/10 self-center" />
            <button
              type="button"
              onClick={(e) => handleClick(e, 'admin')}
              className={cn(
                'relative flex flex-col items-center justify-center w-[60px] h-[60px] rounded-2xl',
                'text-white/60 no-underline transition-all duration-[200ms]',
                'hover:text-white hover:bg-white/10 hover:-translate-y-[5px] hover:scale-110',
                activePage === 'admin' && 'text-accent-cyan bg-[rgba(34,211,238,0.15)] shadow-[0_0_20px_rgba(34,211,238,0.2)] -translate-y-2 scale-[1.15]'
              )}
            >
              <div className="dock-icon">
                <ShieldCheck className="w-6 h-6" strokeWidth={2} />
              </div>
              <span
                className={cn(
                  'text-[10px] mt-1 font-medium opacity-0 translate-y-[5px] transition-all duration-[200ms] max-md:hidden',
                  activePage === 'admin' && 'opacity-100 translate-y-0'
                )}
              >
                Admin
              </span>
            </button>
          </>
        )}
      </div>
    </nav>
  )
}
