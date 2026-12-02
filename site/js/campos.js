// Conversão entre o que se digita na tela e o que vai para o banco.
import { lerNumeroBR, formatarNumero, lerDataBR, formatarData } from './formato.js';

export function lerCampo(campo, texto) {
  const t = texto === null || texto === undefined ? '' : String(texto).trim();
  switch (campo.tipo) {
    case 'numero': return lerNumeroBR(t);
    case 'data': return t ? lerDataBR(t) : null;
    case 'sim_nao': return t === 'true';
    case 'cnpj': return t ? t.replace(/\D/g, '') : null;
    default: return t || null;
  }
}

export function mostrarCampo(campo, valor) {
  if (valor === null || valor === undefined) return '';
  switch (campo.tipo) {
    case 'numero': return formatarNumero(valor, campo.casas ?? 2);
    case 'data': return formatarData(valor);
    case 'sim_nao': return valor ? 'Sim' : 'Não';
    case 'cnpj': {
      const d = String(valor).replace(/\D/g, '');
      return d.length === 14 ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}` : d;
    }
    default: return String(valor);
  }
}

export function validarObrigatorios(campos, registro) {
  return campos.filter((c) => c.obrigatorio && (registro[c.nome] === null || registro[c.nome] === undefined || registro[c.nome] === ''))
    .map((c) => c.rotulo);
}
