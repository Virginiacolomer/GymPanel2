import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EjercicioModalComponent, SaveEjercicioEvent } from './ejercicio-modal';

describe('EjercicioModalComponent', () => {
  let component: EjercicioModalComponent;
  let fixture: ComponentFixture<EjercicioModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EjercicioModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EjercicioModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit save with full exercise data when submit() is called on valid form', () => {
    let savedEvent: SaveEjercicioEvent | null = null;
    component.save.subscribe((val) => (savedEvent = val));

    component.form.setValue({
      nombre: 'Press militar',
      grupoMuscularId: 2,
      equipamiento: 'Mancuernas (Peso libre)',
      descripcion: 'Ejercicio para hombros',
      tecnica: '1. Sentarse erguido. 2. Empujar hacia arriba.',
    });
    const imagenValida = new File(['img'], 'press.jpg', { type: 'image/jpeg' });
    component.selectedImageFile.set(imagenValida);
    component.submit();

    expect(savedEvent).toBeTruthy();
    expect(savedEvent!.nombre).toBe('Press militar');
    expect(savedEvent!.grupoMuscularId).toBe(2);
    expect(savedEvent!.equipamiento).toBe('Mancuernas (Peso libre)');
    expect(savedEvent!.descripcion).toBe('Ejercicio para hombros');
    expect(savedEvent!.tecnica).toBe('1. Sentarse erguido. 2. Empujar hacia arriba.');
  });

  it('should not emit save when form is invalid', () => {
    let emitted = false;
    component.save.subscribe(() => (emitted = true));

    component.form.setValue({
      nombre: '   ',
      grupoMuscularId: null,
      equipamiento: '',
      descripcion: '',
      tecnica: '',
    });
    component.submit();

    expect(emitted).toBe(false);
  });
  it('CA-002.2 (E14): rechaza crear ejercicio sin imagen mostrando el mensaje exacto', () => {
    let emitted = false;
    component.save.subscribe(() => (emitted = true));

    component.form.setValue({
      nombre: 'Remo con barra',
      grupoMuscularId: 2,
      equipamiento: '',
      descripcion: 'Espalda',
      tecnica: '',
    });
    component.submit();

    expect(emitted).toBe(false);
    expect(component.fileError()).toBe('El ejercicio necesita una imagen');
  });

  it('CA-002.3: rechaza archivo PDF o imagen mayor a 5 MB en onFileChange', () => {
    const pdf = new File(['%PDF'], 'ficha.pdf', { type: 'application/pdf' });
    component.onFileChange({ target: { files: [pdf] } } as unknown as Event);
    expect(component.selectedImageFile()).toBeNull();
    expect(component.fileError()).toContain('JPG, PNG o WEBP');

    const grande = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', {
      type: 'image/png',
    });
    component.onFileChange({ target: { files: [grande] } } as unknown as Event);
    expect(component.selectedImageFile()).toBeNull();
    expect(component.fileError()).toContain('5 MB');
  });
});
