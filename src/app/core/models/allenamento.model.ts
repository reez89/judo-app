export type TipoAllenamento = 'allenamento' | 'randori' | 'kata' | 'gara';

export const TIPI_ALLENAMENTO: readonly TipoAllenamento[] = ['allenamento', 'randori', 'kata', 'gara'];

export const TIPO_LABEL: Record<TipoAllenamento, string> = {
  allenamento: 'Allenamento', randori: 'Randori', kata: 'Kata', gara: 'Gara'
};

/** Dati letti da Health Connect (orologio o altre app), se l'utente li ha concessi. */
export interface DatiSalute {
  fcMedia?: number;
  fcMax?: number;
  calorie?: number;
}

/** Collegamento con una sessione nella piattaforma salute (Health Connect, in futuro Apple Salute). */
export interface CollegamentoSalute {
  id: string;
  /** 'app': sessione scritta da noi, che teniamo allineata; 'esterna': di un'altra app, solo letta. */
  origine: 'app' | 'esterna';
}

export interface Allenamento {
  id: string;
  /** Inizio in ISO 8601. */
  inizio: string;
  durataMin: number;
  tipo: TipoAllenamento;
  nota: string;
  /** Id delle tecniche provate. */
  tecniche: string[];
  /** Da 1 a 5. */
  intensita?: number;
  salute?: DatiSalute;
  collegamento?: CollegamentoSalute;
  /** Modifiche non ancora inviate alla piattaforma salute. */
  daInviare?: boolean;
}

/** I campi che l'utente compila nel modulo. */
export type DatiAllenamento = Pick<Allenamento, 'inizio' | 'durataMin' | 'tipo' | 'nota' | 'tecniche' | 'intensita'>;

export function fineAllenamento(a: Pick<Allenamento, 'inizio' | 'durataMin'>): Date {
  return new Date(new Date(a.inizio).getTime() + a.durataMin * 60_000);
}
