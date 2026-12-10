import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: 'new-password' | 'current-password'
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[11px] font-medium text-slate-300">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          required
          minLength={6}
          className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#0b1321] px-3 pr-11 text-sm text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan/40 focus:ring-1 focus:ring-cyan/30"
        />
        <button
          type="button"
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible((current) => !current)}
          className="absolute right-2 top-1/2 rounded-md p-2 text-muted-foreground transition hover:text-slate-200"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  )
}
