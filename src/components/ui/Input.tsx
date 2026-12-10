import { InputHTMLAttributes } from 'react'
export default function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-sophi-500/40 ${className}`} {...rest} />
}
