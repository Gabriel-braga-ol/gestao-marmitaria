import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { LoginPage } from './features/autenticacao/LoginPage'
import { RotaProtegida } from './features/autenticacao/RotaProtegida'
import { SessaoProvider } from './features/autenticacao/SessaoProvider'
import { InicioPage } from './features/inicio/InicioPage'
import { LayoutAutenticado } from './features/layout/LayoutAutenticado'
import { NovoPedidoPage } from './features/pedidos/NovoPedidoPage'
import { PedidoDetalhePage } from './features/pedidos/PedidoDetalhePage'
import { PedidosPage } from './features/pedidos/PedidosPage'

function App() {
  return (
    <SessaoProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RotaProtegida />}>
            <Route element={<LayoutAutenticado />}>
              <Route path="/" element={<InicioPage />} />
              <Route path="/pedidos" element={<PedidosPage />} />
              <Route path="/pedidos/novo" element={<NovoPedidoPage />} />
              <Route path="/pedidos/:id" element={<PedidoDetalhePage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SessaoProvider>
  )
}

export default App
