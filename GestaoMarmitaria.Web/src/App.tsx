import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { LoginPage } from './features/autenticacao/LoginPage'
import { RotaProtegida } from './features/autenticacao/RotaProtegida'
import { SessaoProvider } from './features/autenticacao/SessaoProvider'
import { CardapioPage } from './features/cardapio/CardapioPage'
import { ClienteFormularioPage } from './features/clientes/ClienteFormularioPage'
import { ClientesPage } from './features/clientes/ClientesPage'
import { InicioPage } from './features/inicio/InicioPage'
import { LayoutAutenticado } from './features/layout/LayoutAutenticado'
import { NovoPedidoPage } from './features/pedidos/NovoPedidoPage'
import { PedidoDetalhePage } from './features/pedidos/PedidoDetalhePage'
import { PedidosPage } from './features/pedidos/PedidosPage'
import { RelatorioFinanceiroPage } from './features/relatorios/RelatorioFinanceiroPage'
import { ProdutoFormularioPage } from './features/produtos/ProdutoFormularioPage'
import { ProdutosPage } from './features/produtos/ProdutosPage'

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
              <Route path="/clientes" element={<ClientesPage />} />
              <Route path="/clientes/novo" element={<ClienteFormularioPage />} />
              <Route path="/clientes/:id/editar" element={<ClienteFormularioPage />} />
              <Route path="/produtos" element={<ProdutosPage />} />
              <Route path="/produtos/novo" element={<ProdutoFormularioPage />} />
              <Route path="/produtos/:id/editar" element={<ProdutoFormularioPage />} />
              <Route path="/cardapio" element={<CardapioPage />} />
              <Route path="/relatorios/financeiro" element={<RelatorioFinanceiroPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SessaoProvider>
  )
}

export default App
