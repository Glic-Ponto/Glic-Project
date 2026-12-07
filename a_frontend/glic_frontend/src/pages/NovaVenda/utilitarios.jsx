import { Camera, Monitor, MonitorSmartphone, Package, Radar, SunDim, Wrench } from "lucide-react";

export const centavos = valor => Math.round(Number(valor) * 100);
export const novoId = () => (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));

// Aceita "20", "20,5", "1.234,56" e "20.50".
export function lerValor(texto) {
  const bruto = String(texto ?? "").trim().replace(/\s|R\$/g, "");
  if (!bruto) return 0;
  const normal = bruto.includes(",") ? bruto.replace(/\./g, "").replace(",", ".") : bruto;
  return /^\d+(\.\d{0,2})?$/.test(normal) ? Number(normal) : NaN;
}

const semAcento = valor => String(valor || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const normalizar = semAcento;

export function IconeProduto({ produto, tamanho = 20 }) {
  const texto = semAcento((produto?.categoria || "") + " " + (produto?.nome || ""));
  const Icone = /pelic|insulf|film/.test(texto) ? SunDim
    : /camera/.test(texto) ? Camera
    : /sensor|radar|estacion/.test(texto) ? Radar
    : /multim|central|som|radio|audio|tela/.test(texto) ? Monitor
    : Package;
  return <Icone size={tamanho} aria-hidden="true" />;
}

export const iconesServico = { insulfilm: SunDim, multimidia: MonitorSmartphone, acessorios: Wrench };

export const subtotalItens = itens => itens.reduce((soma, item) => soma + centavos(item.preco) * item.quantidade, 0) / 100;
