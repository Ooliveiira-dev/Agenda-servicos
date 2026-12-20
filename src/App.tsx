import { Routes, Route, Navigate } from 'react-router'
import Login from './pages/Login'
import Cadastro from './pages/Cadastro'
import Painel from './pages/Painel'
import RotaProtegida from './components/RotaProtegida'
import Agendar from './pages/Agendar'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<Cadastro />} />
      <Route
        path="/painel"
        element={
          <RotaProtegida>
            <Painel />
          </RotaProtegida>
        }
      />
      <Route path="/:slug" element={<Agendar />} />
    </Routes>
  )
}

export default App