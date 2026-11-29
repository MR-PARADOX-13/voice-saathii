import Dexie, { type EntityTable } from 'dexie'

/** A single key/value row used for small bits of app state that must survive a reload (e.g. the draft bill). */
export interface KeyValueRow {
  key: string
  value: unknown
}

export const db = new Dexie('voicesaathi') as Dexie & {
  keyValue: EntityTable<KeyValueRow, 'key'>
}

db.version(1).stores({
  keyValue: 'key',
})

export async function kvGet<T>(key: string): Promise<T | undefined> {
  const row = await db.keyValue.get(key)
  return row?.value as T | undefined
}

export async function kvSet(key: string, value: unknown): Promise<void> {
  await db.keyValue.put({ key, value })
}
