import { ValueObject } from '@app/shared';
import { ValidationEmailError } from '@app/shared';
import { Either, left, right } from '@app/shared';

export interface EmailProps {
  value: string;
}

export class Email extends ValueObject<EmailProps> {
  private constructor(props: EmailProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  public static create(email: string): Either<ValidationEmailError, Email> {
    if (email === undefined || email === null || email.trim().length === 0) {
      return left(ValidationEmailError.create(email || ''));
    }

    if (!Email.isValidEmail(email)) {
      return left(ValidationEmailError.create(email));
    }

    return right(new Email({ value: email }));
  }

  private static isValidEmail(email: string): boolean {
    const re = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
    return re.test(email);
  }
}
