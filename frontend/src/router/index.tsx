import { createBrowserRouter, Navigate, redirect } from 'react-router-dom'
import AppShell from '@/components/AppShell'
import LoginView from '@/views/LoginView'
import PedidosView from '@/views/PedidosView'
import PedidoView from '@/views/PedidoView'
import AnalizandoView from '@/views/AnalizandoView'
import PropuestaView from '@/views/PropuestaView'
import PdfView from '@/views/PdfView'
import EnviadaView from '@/views/EnviadaView'
import AceptadaView from '@/views/AceptadaView'
import ClienteView from '@/views/ClienteView'
import CatalogoView from '@/views/CatalogoView'
import NegocioView from '@/views/NegocioView'
import TableroView from '@/views/TableroView'
import { getSession } from '@/viewmodels/useSession'

const requireAuth = () => (getSession() ? null : redirect('/login'))
const skipIfLoggedIn = () => (getSession() ? redirect('/pedidos') : null)

export const router = createBrowserRouter([
  { path: '/login', element: <LoginView />, loader: skipIfLoggedIn },
  // Enlace público del cliente (sin sesión)
  { path: '/c/:token', element: <ClienteView /> },
  {
    path: '/',
    element: <AppShell />,
    loader: requireAuth,
    children: [
      { index: true, element: <Navigate to="/pedidos" replace /> },
      { path: 'pedidos', element: <PedidosView /> },
      { path: 'pedidos/:id', element: <PedidoView /> },
      { path: 'pedidos/:id/analizando', element: <AnalizandoView /> },
      { path: 'cotizaciones/:number', element: <PropuestaView /> },
      { path: 'cotizaciones/:number/pdf', element: <PdfView /> },
      { path: 'cotizaciones/:number/enviada', element: <EnviadaView /> },
      { path: 'cotizaciones/:number/aceptada', element: <AceptadaView /> },
      { path: 'catalogo', element: <CatalogoView /> },
      { path: 'negocio', element: <NegocioView /> },
      { path: 'tablero', element: <TableroView /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
