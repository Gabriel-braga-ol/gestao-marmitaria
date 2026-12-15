import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { LoginPage } from './features/autenticacao/LoginPage'
import { RotaProtegida } from './features/autenticacao/RotaProtegida'
import { SessaoProvider } from './features/autenticacao/SessaoProvider'
import { InicioPage } from './features/inicio/InicioPage'

function App() {
  return (
    <SessaoProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RotaProtegida />}>
            <Route path="/" element={<InicioPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SessaoProvider>
  )
}

export default App
