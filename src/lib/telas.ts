/**
 * Peças que as telas de gestão (reservas, projetos, usuários, espaços e logs)
 * têm em comum: a faixa de números do topo (com minigráfico opcional) e o
 * avatar com as iniciais.
 */
import { html, icone, juntar, raw } from './html';

interface Stat {
  /** Nome do símbolo no sprite, sem o prefixo `i-`. */
  icone: string;
  numero: number | string;
  rotulo: string;
  /** Tom do quadradinho do ícone (e do minigráfico); sem ele, neutro. */
  tom?: 'ok' | 'busy' | 'booked' | 'down';
  /** Valores ao longo do tempo, do mais antigo ao de agora: vira o minigráfico. */
  serie?: readonly number[];
  /** O que a série mede, dito no title do cartão. */
  serieRotulo?: string;
}

/** Desenha a faixa de números dentro do contêiner `id`. */
export function pintarStats(id: string, itens: Stat[]): void {
  const alvo = document.getElementById(id);
  if (!alvo) return;

  alvo.innerHTML = juntar(itens.map((item, i) => html`
    <div class="stat" data-tone="${item.tom ?? ''}" title="${item.serie && item.serieRotulo ? item.serieRotulo : ''}">
      <span class="stat__tile">${icone(item.icone)}</span>
      <div class="stat__texto">
        <div class="stat__num">${String(item.numero)}</div>
        <div class="stat__label">${item.rotulo}</div>
      </div>
      ${raw(item.serie && item.serie.length > 1 ? minigrafico(item.serie, `${id}-${i}`) : '')}
    </div>`));
}

/** Tamanho do desenho do minigráfico, em unidades do viewBox. */
const LARGURA = 80;
const ALTURA = 32;
/** Folga em cima e embaixo, para a linha não encostar na borda. */
const FOLGA = 3;

/**
 * Linha suave com área esmaecida embaixo, na cor do tom do cartão
 * (currentColor). Decorativa: o número ao lado é quem informa, então o
 * desenho fica fora da árvore de acessibilidade.
 */
function minigrafico(serie: readonly number[], chave: string): string {
  const maior = Math.max(...serie);
  const menor = Math.min(...serie);
  const faixa = maior - menor;
  const passo = LARGURA / (serie.length - 1);

  // Série constante fica no meio, em vez de grudada no chão.
  const pontos = serie.map((valor, i): [number, number] => [
    i * passo,
    faixa ? ALTURA - FOLGA - ((valor - menor) / faixa) * (ALTURA - 2 * FOLGA) : ALTURA / 2,
  ]);

  const linha = curva(pontos);
  const area = `${linha} L${LARGURA} ${ALTURA} L0 ${ALTURA} Z`;
  const gradiente = `mg-${chave}`;

  return html`
    <svg class="stat__grafico" viewBox="0 0 ${String(LARGURA)} ${String(ALTURA)}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${gradiente}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="currentColor" stop-opacity="0.22" />
          <stop offset="1" stop-color="currentColor" stop-opacity="0" />
        </linearGradient>
      </defs>
      <path d="${area}" fill="url(#${gradiente})" stroke="none" />
      <path d="${linha}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
    </svg>`;
}

/**
 * Caminho SVG que passa por todos os pontos com curvas de Bézier (Catmull-Rom
 * com tensão baixa): a linha ondula sem passar acima do maior valor por muito.
 */
function curva(pontos: readonly [number, number][]): string {
  const fmt = (n: number): string => n.toFixed(2);
  let d = `M${fmt(pontos[0][0])} ${fmt(pontos[0][1])}`;

  for (let i = 0; i < pontos.length - 1; i += 1) {
    const p0 = pontos[Math.max(0, i - 1)];
    const p1 = pontos[i];
    const p2 = pontos[i + 1];
    const p3 = pontos[Math.min(pontos.length - 1, i + 2)];
    const t = 1 / 6;

    const c1 = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t];
    const c2 = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t];
    d += ` C${fmt(c1[0])} ${fmt(c1[1])} ${fmt(c2[0])} ${fmt(c2[1])} ${fmt(p2[0])} ${fmt(p2[1])}`;
  }

  return d;
}

/**
 * "Ana Paula Souza" vira "AS": primeira letra do primeiro e do último nome.
 * Só palavras que começam com letra contam: "Paula Pesquisadora (teste)"
 * dava "P(".
 */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter((p) => /^\p{L}/u.test(p));
  if (!partes.length) return '?';
  const letras = partes.length === 1
    ? partes[0].slice(0, 2)
    : partes[0][0] + partes[partes.length - 1][0];
  return letras.toUpperCase();
}

/** Bolinha com as iniciais. Decorativa: o nome vem escrito ao lado. */
export function avatar(nome: string): ReturnType<typeof raw> {
  return raw(html`<span class="av" aria-hidden="true">${iniciais(nome)}</span>`);
}
