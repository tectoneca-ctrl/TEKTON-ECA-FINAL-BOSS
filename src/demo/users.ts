import type { User } from '../store'

export const DEMO_USERS: User[] = [
  { id: 1, name: 'Dana Admin', email: 'admin@tekton.ph', role: 'admin', password: 'Admin@2026' },
  { id: 2, name: 'Aira Mendoza', email: 'assistant@tekton.ph', role: 'assistant_manager', password: 'Assist@2026' },
  { id: 3, name: 'Ramon Villanueva', email: 'supervisor@tekton.ph', role: 'site_supervisor', password: 'Site@2026', project: 'P-001' },
  { id: 4, name: 'Mark Santos', email: 'foreman@tekton.ph', role: 'foreman', password: 'Foreman@2026', project: 'P-001' },
  { id: 5, name: 'Carlo Dela Cruz', email: 'client@tekton.ph', role: 'client', password: 'Client@2026', project: 'P-001' },
  { id: 6, name: 'Ana Reyes', email: 'documents@tekton.ph', role: 'documents', password: 'Docs@2026' },
  { id: 7, name: 'Jose Lim', email: 'budget@tekton.ph', role: 'budget', password: 'Budget@2026' },
  { id: 8, name: 'Ben Ramos', email: 'asset@tekton.ph', role: 'asset', password: 'Asset@2026' },
  { id: 9, name: 'Maria Santos', email: 'hr@tekton.ph', role: 'hr', password: 'People@2026' },
  { id: 10, name: 'Liza Cruz', email: 'finance@tekton.ph', role: 'finance', password: 'Finance@2026' },
]
