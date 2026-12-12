import { DatiSalute } from '../models/allenamento.model';
import {
  DisponibilitaSalute, NESSUN_PERMESSO, PermessiSalute, SaluteGateway, SessioneDaScrivere, SessioneEsterna
} from './salute.gateway';

/** Health Connect finto, per i test: tiene le sessioni in memoria. */
export class FakeSaluteGateway extends SaluteGateway {
  stato: DisponibilitaSalute = 'disponibile';
  concessi: PermessiSalute = NESSUN_PERMESSO;
  /** Permessi che l'utente concederà alla prossima richiesta. */
  daConcedere: PermessiSalute = { scrittura: true, lettura: true, frequenza: true, calorie: true };
  scritte = new Map<string, SessioneDaScrivere>();
  esterne: SessioneEsterna[] = [];
  dati: DatiSalute = {};
  installata = false;
  guasto = false;
  private contatore = 0;

  async disponibilita(): Promise<DisponibilitaSalute> { return this.stato; }
  async permessi(): Promise<PermessiSalute> { return this.concessi; }
  async richiediPermessi(): Promise<PermessiSalute> { return this.concessi = this.daConcedere; }
  async installa(): Promise<void> { this.installata = true; }
  async scrivi(s: SessioneDaScrivere): Promise<string> {
    if (this.guasto) throw new Error('guasto');
    const id = `hc-${++this.contatore}`;
    this.scritte.set(id, s);
    return id;
  }
  async cancella(id: string): Promise<void> {
    if (this.guasto) throw new Error('guasto');
    this.scritte.delete(id);
  }
  async leggiSessioni(da: number, a: number): Promise<SessioneEsterna[]> {
    return this.esterne.filter(s => s.fine > da && s.inizio < a);
  }
  async datiSalute(): Promise<DatiSalute> { return this.dati; }
}

export const TUTTI_I_PERMESSI: PermessiSalute = { scrittura: true, lettura: true, frequenza: true, calorie: true };
