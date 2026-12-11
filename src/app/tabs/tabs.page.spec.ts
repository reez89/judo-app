import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { TabsPage, isDetailUrl } from './tabs.page';

describe('TabsPage', () => {
  let component: TabsPage;
  let fixture: ComponentFixture<TabsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TabsPage],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(TabsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('mostra la barra delle sezioni fuori dalle schede di dettaglio', () => {
    expect(component.hideTabBar()).toBeFalse();
  });
});

describe('isDetailUrl', () => {
  it('riconosce le schede di dettaglio', () => {
    expect(isDetailUrl('/tabs/tecniche/osoto-gari')).toBeTrue();
    expect(isDetailUrl('/tabs/cinture/kyu-4')).toBeTrue();
    expect(isDetailUrl('/tabs/kata/nage-no-kata')).toBeTrue();
  });

  it('non considera dettaglio le liste', () => {
    expect(isDetailUrl('/tabs/tecniche')).toBeFalse();
    expect(isDetailUrl('/tabs/preferiti')).toBeFalse();
    expect(isDetailUrl('/tabs/tecniche?q=x')).toBeFalse();
    expect(isDetailUrl('/')).toBeFalse();
  });
});
