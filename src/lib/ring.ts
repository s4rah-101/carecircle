import type { loadDashboard } from './dashboard'
import { startOfToday } from './dates'

type Dashboard = Pick<Awaited<ReturnType<typeof loadDashboard>>, 'done' | 'pending' | 'visits' | 'updates' | 'loadedAt'>

/** One piece of the circle. It is closed once someone (`by`) has done their part. */
export type Piece = {
  id: string
  kind: 'task' | 'note' | 'visit'
  title: string
  notes?: string | null
  closed: boolean
  by: string | null
  when: string | null
  /** Overdue, or nobody has taken it on. */
  loose: boolean
}

const MOST = 14

/**
 * Today as a circle: tasks and visits that still need someone are gaps, and finished tasks and
 * today's notes close them. Give a person's id to show only their part.
 */
export function piecesFor({ done, pending, visits, updates, loadedAt }: Dashboard, person?: string) {
  const today = Date.parse(startOfToday(loadedAt))
  const mine = (id: string | null) => !person || id === person
  const open: Piece[] = [
    ...pending.filter((task) => mine(task.assignee_id)).map((task): Piece => ({
      id: task.id, kind: 'task', title: task.title, notes: task.notes, closed: false, by: task.assignee_id, when: task.due_at,
      loose: !task.assignee_id || (task.due_at !== null && Date.parse(task.due_at) < loadedAt.getTime()),
    })),
    ...visits.filter((visit) => !person && !visit.companion_id).map((visit): Piece => ({
      id: visit.id, kind: 'visit', title: visit.title, closed: false, by: null, when: visit.starts_at, loose: true,
    })),
  ]
  const closed: Piece[] = [
    ...done.filter((task) => Date.parse(task.completed_at!) >= today && mine(task.completed_by)).map((task): Piece => ({
      id: task.id, kind: 'task', title: task.title, closed: true, by: task.completed_by, when: task.completed_at, loose: false,
    })),
    ...updates.filter((note) => Date.parse(note.created_at) >= today && mine(note.author_id)).map((note): Piece => ({
      id: note.id, kind: 'note', title: 'A note', closed: true, by: note.author_id, when: note.created_at, loose: false,
    })),
  ]
  const all = [...open, ...closed]
  return {
    // Ordered by id, so a piece stays where it was when it closes.
    pieces: all.slice(0, MOST).sort((a, b) => a.id.localeCompare(b.id)),
    left: open.length,
    whole: open.length === 0 && closed.length > 0,
  }
}

/** Which piece lies under a point, measured from the circle's centre with 0 at the top. */
export function pieceAt(x: number, y: number, count: number) {
  const turn = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1
  return Math.min(count - 1, Math.floor(turn * count))
}
