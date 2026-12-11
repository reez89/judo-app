import { Component, Input } from '@angular/core';
import { CINTURA_LABEL, Cintura } from '../../core/models/technique.model';

@Component({
  selector: 'app-belt-badge',
  standalone: true,
  template: `<span [class]="'judo-chip badge belt-' + cintura">Cintura {{ label.toLowerCase() }}</span>`
})
export class BeltBadgeComponent {
  @Input() cintura!: Cintura;
  get label(): string {
    return CINTURA_LABEL[this.cintura] ?? this.cintura;
  }
}
