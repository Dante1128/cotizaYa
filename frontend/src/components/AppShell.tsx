import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useSession } from '@/viewmodels/useSession'
import { initials } from '@/utils/format'

export default function AppShell() {
  const navigate = useNavigate()
  const { session, logout } = useSession()

  async function out() {
    await logout()
    navigate('/login')
  }

  return (
    <div className="shell">
      <aside className="side">
        <div>
          <b className="logo">Cotiza Ya<span>.</span></b>
          {session && (
            <div className="who">
              <span className="avatar">{initials(session.workshop)}</span>
              <span><b>{session.workshop}</b><small>{session.owner}</small></span>
            </div>
          )}
        </div>
        <nav className="nav" aria-label="Secciones">
          <NavLink to="/pedidos">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>Pedidos
          </NavLink>
          <NavLink to="/catalogo">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 12h16M4 19h16M8 3v4M15 10v4M11 17v4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>Catálogo
          </NavLink>
          <NavLink to="/tablero">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11M12 20V4M19 20v-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>Tablero
          </NavLink>
          <NavLink to="/negocio">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-5h4v5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>Negocio
          </NavLink>
        </nav>
        <button className="out" type="button" onClick={out}>Cerrar sesión</button>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  )
}
