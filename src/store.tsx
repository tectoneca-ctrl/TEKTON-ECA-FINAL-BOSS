import { CloudStoreProvider } from './backend/CloudStore'
import { createContext, useContext, lazy, Suspense, ReactNode } from 'react'
import type { Role } from './roles'

export interface User { id: number; name: string; email: string; role: Role; password: string; project?: string; avatar?: string; financeViewProject?: string }
export type Rec = Record<string, string> & { id: string }
export interface Log { at: string; by: string; msg: string }
export interface Settings { version?: number; company: string; vat: number; markup: number; retention: number }


export const projectCodes = (rows: Rec[]) => rows.map(p => ({ code: p.code, name: p.name, site: p.site }))
export const nextProjectCode = (rows: Rec[]) => `P-${String(Math.max(0, ...rows.map(r => parseInt((r.code ?? '').replace(/\D/g, ''), 10) || 0)) + 1).padStart(3, '0')}`

export const SCOPED: Role[] = ['client', 'foreman', 'site_supervisor']


export type Awaitable<T> = T | Promise<T>
export interface Mutation { action: 'insert' | 'update' | 'delete' | 'decide' | 'pay_invoice' | 'generate_payroll'; module: string; id?: string; data?: Record<string, string> }
export interface FinanceSummary { code: string; name: string; site: string; budget: number; spent: number; billed: number; collected: number; balance: number; overdue: number }
export interface Store {
  backend: 'demo' | 'supabase'; readableModules: string[]; financeSummary: FinanceSummary[]
  batch: (ops: Mutation[]) => Awaitable<void>
  payInvoice: (invoice: Rec) => Awaitable<void>
  me: User | null; users: User[]; data: Record<string, Rec[]>; log: Log[]; settings: Settings
  login: (email: string, password: string, remember: boolean) => Awaitable<boolean>; logout: () => Awaitable<void>
  setPassword: (id: number, pw: string) => Awaitable<void>
  setAvatar: (url: string) => Awaitable<void>
  verify: (email: string, password: string) => Awaitable<boolean>; requestReset: (email: string) => Awaitable<void>
  read: string[]; markRead: (ids: string[]) => Awaitable<void>; updateName: (name: string) => Awaitable<void>; changePassword: (oldPw: string, newPw: string) => Awaitable<string | null>
  proj: string; setProj: (p: string) => Awaitable<void>; addLog: (m: string) => Awaitable<void>; setUserProject: (id: number, code: string) => Awaitable<void>
  addUser: (u: Omit<User, 'id'>) => Awaitable<void>; setRole: (id: number, r: Role) => Awaitable<void>; setFinanceView: (id: number, scope: string) => Awaitable<void>; removeUser: (id: number) => Awaitable<void>
  add: (k: string, r: Record<string, string>, quiet?: boolean) => Awaitable<string>
  decideApproval: (a: Rec, status: 'Approved' | 'Rejected') => Awaitable<void>
  update: (k: string, id: string, patch: Record<string, string>, quiet?: boolean) => Awaitable<void>
  remove: (k: string, id: string, quiet?: boolean) => Awaitable<void>
  setSettings: (s: Settings) => Awaitable<void>
}
export const StoreContext = createContext<Store>(null as unknown as Store)
export const useStore = () => useContext(StoreContext)

// Demo store (accounts, seed data, browser storage) is split into src/demo/ and is never
// included in production builds: the dynamic import below is dead code when IS_DEMO is false.
const IS_DEMO = !import.meta.env.PROD && import.meta.env.VITE_BACKEND_MODE !== 'supabase'
const DemoStoreProvider = IS_DEMO
  ? lazy(() => import('./demo/DemoStore').then(m => ({ default: m.DemoStoreProvider })))
  : null

export function StoreProvider({ children }: { children: ReactNode }) {
  if (!DemoStoreProvider) return <CloudStoreProvider>{children}</CloudStoreProvider>
  return <Suspense fallback={null}><DemoStoreProvider>{children}</DemoStoreProvider></Suspense>
}
