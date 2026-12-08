import { ValueObject } from '@app/shared';
import { ValidationPhoneError } from '@app/shared';
import { Either, left, right } from '@app/shared';

interface PhoneProps {
  value: string;
}

export class Phone extends ValueObject<PhoneProps> {
  private constructor(props: PhoneProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  public static create(phone: string): Either<ValidationPhoneError, Phone> {
    if (phone === undefined || phone === null || phone.trim().length === 0) {
      return left(ValidationPhoneError.create('El teléfono es obligatorio'));
    }

    if (!Phone.isValidPhone(phone)) {
      return left(ValidationPhoneError.create(phone));
    }

    return right(new Phone({ value: phone }));
  }

  private static isValidPhone(phone: string): boolean {
    const re = /^\+?[0-9]{7,15}$/;
    return re.test(phone.replace(/\s/g, ''));
  }
}
