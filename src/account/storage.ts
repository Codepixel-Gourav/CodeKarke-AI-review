import { account } from './client'

type Row = { slot: string, payload: string, revision: string }
export class ProgressStore {
  private rows = new Map<string, Row>()
  private queue = Promise.resolve()
  pending = 0
  failed = false

  constructor(readonly learner: string, rows: Row[], private notify: () => void) {
    for (const row of rows) this.rows.set(row.slot, row)
  }

  getItem(slot: string) {
    return this.rows.get(slot)?.payload ?? null
  }

  setItem(slot: string, payload: string) {
    const previous = this.rows.get(slot)
    if (previous?.payload === payload) return
    const row = { slot, payload, revision: crypto.randomUUID() }
    this.rows.set(slot, row)
    this.pending++
    this.notify()
    this.queue = this.queue.then(async () => {
      if (this.failed) return
      await account('/progress', { ...row, previous: previous?.revision }, this.learner)
    }).catch(() => { this.failed = true }).finally(() => {
      this.pending--
      this.notify()
    })
  }
}

export let active: ProgressStore | null = null
export function activate(store: ProgressStore | null) { active = store }
export function progressStorage() { return active ?? localStorage }
