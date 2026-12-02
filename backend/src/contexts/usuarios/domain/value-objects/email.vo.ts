import { ValueObject } from '../../../../shared/domain/value-object';
import { ReglaDeNegocioError } from '../../../../shared/domain/domain-error';

export interface EmailProps {
  valor: string;
}

const PATRON_EMAIL = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

export class Email extends ValueObject<EmailProps> {
  private constructor(props: EmailProps) {
    super(props);
  }

  static crear(email: string): Email {
    if (!email || typeof email !== 'string') {
      throw new ReglaDeNegocioError('El email es obligatorio.');
    }
    const normalizado = email.trim().toLowerCase();
    if (!PATRON_EMAIL.test(normalizado)) {
      throw new ReglaDeNegocioError('Formato de email invalido.');
    }
    return new Email({ valor: normalizado });
  }

  get valor(): string {
    return this.props.valor;
  }
}
