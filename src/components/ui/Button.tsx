import { ButtonHTMLAttributes } from 'react'
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
}
export default function Button({ variant = 'primary', className = '', ...rest }: Props) {
  const base = 'px-4 py-2 rounded-md font-semibold text-sm transition disabled:opacity-60 disabled:cursor-wait'
  const v = {
    primary:   'bg-sophi-500 text-white hover:bg-sophi-600',
    secondary: 'bg-slate-100 text-sophi-500 hover:bg-slate-200',
    danger:    'bg-red-50 text-red-700 hover:bg-red-100',
    ghost:     'text-slate-600 hover:bg-slate-100'
  }[variant]
  return <button className={`${base} ${v} ${className}`} {...rest} />
}
