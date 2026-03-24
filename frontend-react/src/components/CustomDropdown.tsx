import { useState, useRef, useEffect, useCallback } from 'react'
import { ChevronDown, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DropdownItem {
  id: string
  label: string
  icon: string
}

interface Props {
  items: readonly DropdownItem[] | DropdownItem[]
  value: string
  onChange: (value: string, item: DropdownItem) => void
  placeholder?: string
  placeholderIcon?: string
}

export default function CustomDropdown({ items, value, onChange, placeholder = 'Select...', placeholderIcon = '📋' }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const selected = (items as DropdownItem[]).find((i) => i.id === value)

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [open])

  const handleSelect = useCallback(
    (item: DropdownItem) => {
      onChange(item.id, item)
      setOpen(false)
    },
    [onChange]
  )

  return (
    <div ref={ref} className={cn('relative w-full select-none', open && 'z-[1000]')}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          'flex items-center gap-3 w-full py-3.5 pl-[18px] pr-[50px] font-sans text-base font-medium text-white',
          'rounded-[50px] outline-none cursor-pointer',
          'transition-all duration-[200ms]',
          !open
            ? 'bg-gradient-to-br from-white/[0.08] to-white/[0.03] border-[1.5px] border-white/15 shadow-[0_4px_20px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.1)]'
            : 'bg-gradient-to-br from-[rgba(34,211,238,0.12)] to-[rgba(34,211,238,0.04)] border-[1.5px] border-[rgba(34,211,238,0.6)] shadow-[0_8px_30px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.2),0_0_40px_rgba(34,211,238,0.25)]'
        )}
        style={{ backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}
      >
        <span className="flex items-center justify-center w-8 h-8 rounded-[10px] text-lg shrink-0 bg-gradient-to-br from-purple-400/30 to-purple-400/10">
          {selected?.icon || placeholderIcon}
        </span>
        <span className={cn('flex-1 text-left truncate', !selected && 'text-white/50')}>
          {selected?.label || placeholder}
        </span>
        <ChevronDown
          className={cn(
            'absolute right-[18px] top-1/2 -translate-y-1/2 w-5 h-5 text-accent-cyan opacity-90 transition-transform duration-[200ms]',
            open && 'rotate-180'
          )}
        />
      </button>

      {/* Menu */}
      <div
        className={cn(
          'absolute top-[calc(100%+8px)] left-0 right-0 rounded-dropdown p-2 z-[1000]',
          'max-h-[280px] overflow-y-auto',
          'transition-all duration-[200ms]',
          open
            ? 'opacity-100 visible translate-y-0'
            : 'opacity-0 invisible -translate-y-2.5'
        )}
        style={{
          background: 'rgba(20, 20, 35, 0.95)',
          backdropFilter: 'blur(30px)',
          WebkitBackdropFilter: 'blur(30px)',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 20px 50px rgba(0,0,0,0.5), 0 0 30px rgba(0,0,0,0.3)',
        }}
      >
        {(items as DropdownItem[]).map((item) => {
          const isSelected = item.id === value
          return (
            <div
              key={item.id}
              onClick={() => handleSelect(item)}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all duration-[200ms] text-white/90',
                'hover:bg-white/[0.08]',
                isSelected && 'bg-gradient-to-br from-[rgba(34,211,238,0.2)] to-[rgba(34,211,238,0.05)]'
              )}
            >
              <span className="flex items-center justify-center w-7 h-7 text-lg shrink-0">{item.icon}</span>
              <span className="flex-1 font-medium">{item.label}</span>
              <Check
                className={cn('w-[18px] h-[18px] text-accent-cyan transition-opacity duration-[200ms]', isSelected ? 'opacity-100' : 'opacity-0')}
                strokeWidth={3}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
