import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BeltBadgeComponent } from './belt-badge.component';

describe('BeltBadgeComponent', () => {
  let fixture: ComponentFixture<BeltBadgeComponent>;

  it('mostra il nome della cintura e usa la sua classe pastello', () => {
    fixture = TestBed.createComponent(BeltBadgeComponent);
    fixture.componentInstance.cintura = 'gialla';
    fixture.detectChanges();
    const badge = fixture.nativeElement.querySelector('.badge') as HTMLElement;
    expect(badge.textContent?.trim()).toBe('Cintura gialla');
    expect(badge.classList).toContain('belt-gialla');
  });
});
