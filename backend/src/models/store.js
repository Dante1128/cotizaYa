import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import seed from './seed.json' with { type: 'json' }

export function openStore(filename, { demo = false } = {}) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true })
  const db = new DatabaseSync(filename)
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS records (
      kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL,
      PRIMARY KEY (kind, id)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS share_token ON records(json_extract(data, '$.shareToken')) WHERE kind = 'quote';
    CREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL);
  `)
  const get = db.prepare('SELECT data FROM records WHERE kind=? AND id=?')
  const all = db.prepare('SELECT data FROM records WHERE kind=? ORDER BY rowid')
  const write = db.prepare('INSERT INTO records VALUES (?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data')
  const publicQuote = db.prepare("SELECT data FROM records WHERE kind='quote' AND json_extract(data,'$.shareToken')=? AND json_extract(data,'$.status')!='borrador'")
  function transaction(change) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = change()
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  function put(kind, id, value) {
    write.run(kind, id, JSON.stringify(value))
    return value
  }
  transaction(() => {
    if (!demo || get.get('meta', 'initialized')) return
    for (const p of seed.products) put('product', p.id, p)
    for (const o of seed.orders) put('order', o.id, o)
    put('meta', 'initialized', true)
  })
  return {
    db, put, transaction,
    remove: (kind, id) => db.prepare('DELETE FROM records WHERE kind=? AND id=?').run(kind, id),
    get: (kind, id) => JSON.parse(get.get(kind, id)?.data ?? 'null'),
    list: kind => all.all(kind).map(row => JSON.parse(row.data)),
    publicQuote: token => JSON.parse(publicQuote.get(token)?.data ?? 'null'),
  }
}
