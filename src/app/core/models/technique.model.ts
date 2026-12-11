import { MediaItem } from './media.model';
export type Categoria = 'nage-waza' | 'katame-waza';
export type Cintura = 'bianca' | 'gialla' | 'arancione' | 'verde' | 'blu' | 'marrone';

/** Ordine dei gradi Kyu, dalla prima all'ultima cintura. */
export const CINTURE: readonly Cintura[] = ['bianca', 'gialla', 'arancione', 'verde', 'blu', 'marrone'];

export const CINTURA_LABEL: Record<Cintura, string> = {
  bianca: 'Bianca', gialla: 'Gialla', arancione: 'Arancione', verde: 'Verde', blu: 'Blu', marrone: 'Marrone'
};

export interface Technique {
  id: string;
  nomeGiapponese: string;
  nomeItaliano: string;
  categoria: Categoria;
  cintura: Cintura;
  descrizione: string;
  passaggi: string[];
  media: MediaItem[];
  tags: string[];
}
