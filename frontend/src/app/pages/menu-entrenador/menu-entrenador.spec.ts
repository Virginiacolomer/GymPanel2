import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { MenuEntrenador } from './menu-entrenador';

describe('MenuEntrenador', () => {
  let component: MenuEntrenador;
  let fixture: ComponentFixture<MenuEntrenador>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MenuEntrenador],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(MenuEntrenador);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
