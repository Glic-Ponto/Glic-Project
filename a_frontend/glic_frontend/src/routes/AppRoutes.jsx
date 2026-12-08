import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { rotas } from "../constants/rotas";
import RotaPrivada from "./RotaPrivada";
import LayoutAutenticacao from "../components/layout/LayoutAutenticacao/LayoutAutenticacao";
import LayoutInterno from "../components/layout/LayoutInterno/LayoutInterno";
import Inicio from "../pages/Inicio/Inicio";
import Login from "../pages/Login/Login";
import Cadastro from "../pages/Cadastro/Cadastro";
import Perfil from "../pages/Perfil/Perfil";
import Dashboard from "../pages/Dashboard/Dashboard";
import Estoque from "../pages/Estoque/Estoque";
import NovaVenda from "../pages/NovaVenda/NovaVenda";
import Vendas from "../pages/Vendas/Vendas";
import ComprovanteVendaPage from "../pages/ComprovanteVenda/ComprovanteVendaPage";
import Usuarios from "../pages/Usuarios/Usuarios";

function TelaPendente({ titulo }) {
  return <section className="pagina-pendente" aria-labelledby="titulo-pendente"><h1 id="titulo-pendente">{titulo}</h1><p>A tela será implementada na próxima rodada.</p></section>;
}

function RotaInicial() {
  const { usuario, restaurando } = useAuth();
  // Enquanto a sessão salva é restaurada, não mostra a tela inicial para quem já está logado.
  if (restaurando) return null;
  return usuario ? <Navigate to={rotas.dashboard} replace /> : <Inicio />;
}

export default function AppRoutes() {
  return <Routes>
    <Route path="/" element={<RotaInicial />} />
    <Route element={<LayoutAutenticacao />}>
      <Route path={rotas.login} element={<Login />} />
      <Route path={rotas.cadastro} element={<Cadastro />} />
    </Route>
    <Route element={<RotaPrivada />}>
      <Route path="/vendas/:id/comprovante" element={<ComprovanteVendaPage />} />
      <Route element={<LayoutInterno />}>
        <Route path={rotas.dashboard} element={<Dashboard />} />
        <Route path={rotas.novaVenda} element={<NovaVenda />} />
        <Route path={rotas.vendas} element={<Vendas />} />
        <Route path={rotas.estoque} element={<Estoque />} />
        <Route path={rotas.usuarios} element={<Usuarios />} />
        <Route path={rotas.perfil} element={<Perfil />} />
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
