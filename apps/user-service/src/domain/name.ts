import { ValueObject } from '@app/shared';
import { ValidationNameError } from '@app/shared';
import { Either, left, right } from '@app/shared';

const NAMEREGEX = /^[a-zA-ZÀ-ÿ\s]{1,40}$/;

export interface NameProps {
  name: string;
  surname: string;
  surname2?: string;
}

export class Name extends ValueObject<NameProps> {
  constructor(props: NameProps) {
    super(props);
  }

  static create(
    name: string,
    surname: string,
    surname2?: string,
  ): Either<ValidationNameError, Name> {
    const notEmptyResult = this.validateNotEmpty(name, surname, surname2);
    if (notEmptyResult.isLeft()) {
      return left(notEmptyResult.value);
    }

    const formatResult = this.validateFormat(name, surname, surname2);
    if (formatResult.isLeft()) {
      return left(formatResult.value);
    }

    return right(
      new Name({
        name,
        surname,
        surname2,
      }),
    );
  }

  get name(): string {
    return this.props.name;
  }

  get surname(): string {
    return this.props.surname;
  }

  get surname2(): string | undefined {
    return this.props.surname2;
  }

  private static validateNotEmpty(
    name: string,
    surname: string,
    surname2?: string,
  ): Either<ValidationNameError, boolean> {
    if (!name || name.trim().length === 0) {
      return left(ValidationNameError.create(name, surname, surname2));
    }
    if (!surname || surname.trim().length === 0) {
      return left(ValidationNameError.create(name, surname, surname2));
    }
    if (surname2?.trim().length === 0) {
      return left(ValidationNameError.create(name, surname, surname2));
    }
    return right(true);
  }

  private static validateFormat(
    name: string,
    surname: string,
    surname2?: string,
  ): Either<ValidationNameError, boolean> {
    if (!NAMEREGEX.test(name)) {
      return left(ValidationNameError.create(name, surname, surname2));
    }
    if (!NAMEREGEX.test(surname)) {
      return left(ValidationNameError.create(name, surname, surname2));
    }
    if (surname2 && !NAMEREGEX.test(surname2)) {
      return left(ValidationNameError.create(name, surname, surname2));
    }

    return right(true);
  }
}
