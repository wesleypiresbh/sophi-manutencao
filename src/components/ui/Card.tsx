import { ReactNode } from 'react'
export default function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`bg-white border border-slate-200 rounded-lg p-5 ${className}`}>{children}</div>
}
