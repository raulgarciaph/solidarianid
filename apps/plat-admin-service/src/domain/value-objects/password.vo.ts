import { ValueObject } from '@app/shared';
import { ValidationPasswordError } from '@app/shared';
import { Either, left, right } from '@app/shared';

export interface PasswordProps {
  value: string;
}

export class Password extends ValueObject<PasswordProps> {
  private constructor(props: PasswordProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  public static create(
    password: string,
    isHashed: boolean = false,
  ): Either<ValidationPasswordError, Password> {
    if (!password || password.trim().length === 0) {
      return left(
        ValidationPasswordError.create('La contraseña no puede estar vacía'),
      );
    }

    if (!isHashed && password.length < 6) {
      return left(
        ValidationPasswordError.create(
          'La contraseña debe tener al menos 6 carácteres',
        ),
      );
    }

    return right(new Password({ value: password }));
  }
}
