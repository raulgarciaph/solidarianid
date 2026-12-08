/* eslint-disable no-useless-escape */
import { ValueObject } from '@app/shared';
import { ValidationEmailError } from '@app/shared';
import { Either, left, right } from '@app/shared';

const EMAILREGEX =
  /^(([^<>()[\]\.,;:\s@\"]+(\.[^<>()[\]\.,;:\s@\"]+)*)|(\".+\"))@(([^<>()[\]\.,;:\s@\"]+\.)+[^<>()[\]\.,;:\s@\"]{2,})$/i;

interface EmailProps {
  value: string;
}

export class Email extends ValueObject<EmailProps> {
  constructor(props: EmailProps) {
    super(props);
  }

  static create(email: string): Either<ValidationEmailError, Email> {
    if (!email || email.trim().length === 0) {
      return left(ValidationEmailError.create(email));
    }
    if (!EMAILREGEX.test(email)) {
      return left(ValidationEmailError.create(email));
    }

    return right(new Email({ value: email }));
  }

  get value(): string {
    return this.props.value;
  }
}
