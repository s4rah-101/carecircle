// Mirrors supabase/migrations. Update both together.
export type Role = 'coordinator' | 'family' | 'caregiver'

export const ROLE_LABELS: Record<Role, string> = {
  coordinator: 'Coordinator',
  family: 'Family',
  caregiver: 'Caregiver',
}

export type CareCircle = {
  id: string
  elder_name: string
  birth_year: number | null
  city: string | null
  notes: string | null
}

export type Membership = { role: Role; circle: CareCircle }

export type Member = { user_id: string; role: Role; full_name: string }

export type CareTask = {
  id: string
  title: string
  notes: string | null
  assignee_id: string | null
  due_at: string | null
  status: 'pending' | 'done'
  completed_at: string | null
  completed_by: string | null
  created_by: string | null
}

export type Appointment = {
  id: string
  title: string
  doctor: string | null
  location: string | null
  notes: string | null
  starts_at: string
  companion_id: string | null
  created_by: string | null
}

export const CATEGORIES = {
  general: 'General',
  meals: 'Meals',
  mood: 'Mood',
  activity: 'Activity',
  observation: 'Something I noticed',
}

export type JournalEntry = {
  id: string
  author_id: string | null
  category: keyof typeof CATEGORIES
  body: string
  created_at: string
}
