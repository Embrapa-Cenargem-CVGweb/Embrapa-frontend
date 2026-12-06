/**
 * Tipos de domínio do CVGWeb.
 *
 * O formato acompanha o da API Laravel. Duas noções diferentes de "status" de
 * espaço convivem aqui, e misturá-las foi fonte de bug:
 *
 * - `EstufaSituacao` é o que está gravado no banco e o administrador controla:
 *   ATIVA, RESERVADA, OCUPADA, MANUTENCAO ou INATIVA. RESERVADA e OCUPADA são
 *   bloqueios manuais — a administração segura o espaço sem precisar criar uma
 *   reserva no sistema.
 * - `EstufaStatus` é **derivado** da ocupação e ninguém define à mão: livre,
 *   parcial (sobra vaga), ocupada (lotada com reservas aprovadas) ou reservada
 *   (há ao menos um pedido aguardando aprovação, mesmo com capacidade livre).
 *   Lotada ainda aceita pedido para outro período.
 *   Espaço com situação diferente de ATIVA mostra a própria situação.
 */

/** Situação cadastral do espaço — é isto que grava no banco. */
export type EstufaSituacao = 'ATIVA' | 'RESERVADA' | 'OCUPADA' | 'MANUTENCAO' | 'INATIVA';

/** Situação visível do espaço, calculada a partir da ocupação. */
export type EstufaStatus =
  | 'livre'
  | 'parcial'
  | 'ocupada'
  | 'reservada'
  | 'manutencao'
  | 'inativa';

type ReservaStatus = 'ativa' | 'pendente' | 'cancelada';

/** Chave aceita pelo mapa de status: de espaço ou de reserva. */
export type StatusKey = EstufaStatus | ReservaStatus;

/** Tom visual de um status. Casa com os tokens --ok / --busy / --booked / --down. */
export type Tom = 'ok' | 'busy' | 'booked' | 'down' | 'neutral';


/** Unidade em que a capacidade do espaço é contada. */
export type UnidadeCapacidade = 'VASO' | 'BANCADA';

/** Vasos de um tamanho: "5 vasos de 3 cm". A estufa tem quantos tamanhos quiser. */
interface VasoDoTamanho {
  tamanho_cm: number;
  quantidade: number;
}

export interface Estufa {
  /** Código real do cadastro (CVG01). A chave do mapa é a posição (E01). */
  codigo: string;
  nome: string;
  tipo: string;
  setor?: string;
  /** Derivado da ocupação — não é o que se grava. */
  status: EstufaStatus;
  /** O que está no banco e o administrador altera. */
  situacao: EstufaSituacao;
  area: string;
  /** Número de bancadas do espaço. Informativo. */
  cap: number;
  /** Unidade da capacidade reservável. */
  unidade: UnidadeCapacidade;
  /** Capacidade reservável total. */
  capacidadeTotal: number;
  /** Quanto está tomado hoje. */
  ocupado: number;
  /** Quanto sobra hoje. */
  disponivel: number;
  /**
   * O que se reserva aqui, a unidade principal primeiro. Vasos e bancadas são
   * contas separadas: numa estufa de vasos, as bancadas também se reservam.
   */
  unidades: UnidadeCapacidade[];
  /** Capacidade de cada unidade reservável. */
  capacidadePor: Partial<Record<UnidadeCapacidade, number>>;
  /** Quanto sobra hoje em cada unidade reservável. */
  livrePor: Partial<Record<UnidadeCapacidade, number>>;
  /** Há reserva hoje, em qualquer unidade. */
  algoReservado?: boolean;
  /** Nome do símbolo no sprite, sem o prefixo `i-`. */
  icon: string;
  desc: string;
  /** Vasos por tamanho. Numa estufa de vasos, a soma é a capacidade reservável. */
  vasos: VasoDoTamanho[];
  /** Faixa de temperatura em que a estufa é mantida (°C). null = não informada. */
  temperaturaMin: number | null;
  temperaturaMax: number | null;
  /** Por que está fora de uso (manutenção, inativa, bloqueada). Vazio se em uso. */
  motivo: string;
  /** Quem pôs o espaço na situação atual, quando ela não é "Disponível". Vazio se a trilha não diz. */
  situacaoPor: string;
  /** Quando a situação atual foi definida, AAAA-MM-DD HH:MM:SS. Vazio se a trilha não diz. */
  situacaoEm: string;
}

/** Espaços indexados pela posição no mapa (E01, E02, ...). */
export type Estufas = Record<string, Estufa>;

export interface Reserva {
  id: string;
  estufaId: string;
  /** Início do período, AAAA-MM-DD (data_inicio na API). */
  data: string;
  /** Fim do período, AAAA-MM-DD (data_fim na API). */
  dataFim: string;
  /** Quantas unidades (vasos ou bancadas) esta reserva toma. */
  quantidade: number;
  /** O que a reserva toma: vasos ou bancadas. */
  unidade: UnidadeCapacidade;
  /** Tamanho dos vasos em cm ("3 vasos de 10 cm"). null em bancadas ou sem tamanho escolhido. */
  tamanhoCm?: number | null;
  /** Código do projeto vinculado. */
  projeto: string;
  /** Título do projeto, quando a API o devolve junto. */
  projetoTitulo?: string;
  /** Para que o espaço será usado. */
  finalidade?: string;
  /** Observações livres. */
  obs?: string;
  /** Nome do funcionário dono da reserva, quando vem da API. */
  pesquisador?: string;
  status: ReservaStatus;
}

/** Situação do acesso de um usuário, como a API devolve. */
export type SituacaoUsuario = 'ATIVO' | 'CONVITE_PENDENTE' | 'INATIVO';

/** Estado do convite de primeiro acesso, como a API resume. */
export interface ConviteDoUsuario {
  /** ENVIADO, NAO_ENVIADO (o e-mail não saiu), VENCIDO ou SEM_CONVITE. */
  estado: 'ENVIADO' | 'NAO_ENVIADO' | 'VENCIDO' | 'SEM_CONVITE';
  mensagem: string;
  erro_codigo?: string | null;
}

/** Usuário da sessão, montado a partir do funcionário devolvido em /login. */
export interface Usuario {
  id: string;
  nome: string;
  /** Dá acesso à administração (super_usuario na API). */
  admin: boolean;
  /** Cargo mostrado na barra lateral. */
  cargo: string;
  /** E-mail institucional: é com ele que a pessoa entra. */
  email?: string;
  /** Identificador interno (coluna `matricula` na API), quando cadastrado. */
  matricula?: string;
  /** Id do cargo, para o formulário de edição pré-selecionar. */
  cargoId?: number;
  /** Em quantos projetos a pessoa esta na equipe. */
  projetos?: number;
  /** Ultimo acesso, como a API devolve (AAAA-MM-DD HH:MM:SS). */
  ultimoAcesso?: string;
  /** Quando a conta foi cadastrada (AAAA-MM-DD HH:MM:SS); desenha os minigráficos. */
  criadoEm?: string;
  /** Situação do acesso; sem senha criada fica CONVITE_PENDENTE. */
  situacao?: SituacaoUsuario;
  /** Como está o convite de quem ainda não criou a senha. */
  convite?: ConviteDoUsuario | null;
}

export interface StatusInfo {
  label: string;
  tom: Tom;
  icon: string;
}

/**
 * Disponibilidade de um espaço num período, como a API responde em
 * `/casas-vegetacao/{id}/disponibilidade`.
 */
export interface Disponibilidade {
  capacidade_total: number;
  ocupado: number;
  disponivel: number;
  unidade: UnidadeCapacidade;
  /** O que se pode reservar na estufa, a principal primeiro. */
  unidades?: UnidadeCapacidade[];
  aceita_reserva: boolean;
  mensagem: string;
  /** Tamanho consultado, quando a pergunta foi por um tamanho de vaso. */
  tamanho_cm?: number | null;
  /** Vasos de cada tamanho e quantos sobram deles no período. Vazio sem lista de vasos. */
  por_tamanho?: { tamanho_cm: number; capacidade: number; livre: number }[];
  cabe?: boolean;
  faltam?: number;
  ocupantes: {
    funcionario?: string;
    projeto?: string;
    quantidade: number;
    data_inicio: string;
    data_fim: string;
    status: string;
  }[];
}
