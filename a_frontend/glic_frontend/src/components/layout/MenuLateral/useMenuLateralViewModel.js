import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { rotas } from "../../../constants/rotas";
import { permissoes } from "../../../constants/permissoes";
import { EVENTO_VENDAS_ALTERADAS, contarVendasRegistradas } from "../../../features/vendas/model/vendasModel";

/** ViewModel do menu lateral: itens visíveis para o perfil, selo com o total de vendas e saída. */
export function useMenuLateralViewModel(onNavegar) {
  const { sair, usuario } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [totalVendas, setTotalVendas] = useState(0);

  // Recalcula a cada troca de tela e sempre que uma venda ou pagamento é registrado.
  useEffect(() => {
    let ativo = true;
    const atualizar = () => contarVendasRegistradas().then(total => { if (ativo) setTotalVendas(total); }).catch(() => { if (ativo) setTotalVendas(0); });
    atualizar();
    window.addEventListener(EVENTO_VENDAS_ALTERADAS, atualizar);
    return () => { ativo = false; window.removeEventListener(EVENTO_VENDAS_ALTERADAS, atualizar); };
  }, [pathname]);

  const podeAcessar = rota => (permissoes[rota] || []).includes(usuario?.perfil);

  function encerrarSessao() {
    sair();
    onNavegar?.();
    navigate(rotas.login);
  }

  return { totalVendas, podeAcessar, encerrarSessao };
}
