import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { requireThat } from './validation.js'

const digest = value => createHash('sha256').update(value).digest()
export function authController(db, config, workshop) {
  const password = digest(config.password)
  return {
    login(req, res) {
      const { identity, password: input } = req.body ?? {}
      requireThat(typeof identity === 'string' && typeof input === 'string', 'Escribe tu correo o celular y tu contraseña.')
      const matches = timingSafeEqual(digest(input), password)
      requireThat(matches && identity.trim().toLowerCase() === config.identity.toLowerCase(), 'Correo o contraseña incorrectos.', 401)
      const token = randomBytes(32).toString('base64url')
      db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now())
      db.prepare('INSERT INTO sessions VALUES (?,?)').run(digest(token).toString('hex'), Date.now() + 86400000)
      res.json({ workshop: workshop(), owner: config.owner, token })
    },
    authorize(req, res, next) {
      const token = /^Bearer ([\w-]+)$/.exec(req.get('Authorization') ?? '')?.[1]
      req.sessionDigest = digest(token ?? '').toString('hex')
      const active = db.prepare('SELECT 1 FROM sessions WHERE digest=? AND expires>?').get(req.sessionDigest, Date.now())
      requireThat(active, 'Inicia sesión para continuar.', 401)
      next()
    },
    logout(req, res) {
      db.prepare('DELETE FROM sessions WHERE digest=?').run(req.sessionDigest)
      res.sendStatus(204)
    },
  }
}
