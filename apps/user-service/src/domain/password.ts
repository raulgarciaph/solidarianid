import { hash, compare, genSalt } from 'bcrypt';
import { AggregateRoot, UniqueEntityID } from '@app/shared';
import { Email } from './email';
import { ValidationEmailError, ValidationPasswordError } from '@app/shared';
import { Either, left, right } from '@app/shared';

const SALTROUNDS = 12;
const PASSWORDMINLENGTH = 8;

export interface PasswordProps {
  email: Email;
  hash?: string;
  salt?: string;
}

export class Password extends AggregateRoot<PasswordProps> {
  constructor(props: PasswordProps, id?: UniqueEntityID) {
    super(props, id);
  }

  static create(
    email: string,
    id?: UniqueEntityID,
  ): Either<ValidationEmailError, Password> {
    const emailResult = Email.create(email);
    if (emailResult.isLeft()) {
      return left(emailResult.value);
    }

    return right(new Password({ email: emailResult.value }, id));
  }

  public get email(): string {
    return this.props.email.value;
  }

  public get hash(): string | undefined {
    return this.props.hash;
  }

  public get salt(): string | undefined {
    return this.props.salt;
  }

  public async setPassword(
    plainText: string,
  ): Promise<Either<ValidationPasswordError, boolean>> {
    const validationResult = validatePassword(plainText);
    if (validationResult.isLeft()) {
      return validationResult;
    }

    if (this.props.hash) {
      return left(ValidationPasswordError.create('Password is already set'));
    }

    const salt = await genSalt(SALTROUNDS);
    const hashedPassword = await hash(plainText, salt);
    this.props.salt = salt;
    this.props.hash = hashedPassword;
    return right(true);
  }

  public async checkPassword(plainText: string): Promise<boolean> {
    if (!this.props.hash || !this.props.salt) {
      return false;
    }

    return await compare(plainText, this.props.hash);
  }
}

function validatePassword(
  password: string,
): Either<ValidationPasswordError, boolean> {
  if (!password || password.trim().length === 0) {
    return left(ValidationPasswordError.create('Password is required'));
  }
  if (password.length < PASSWORDMINLENGTH) {
    return left(
      ValidationPasswordError.create(
        `Password must be at least ${PASSWORDMINLENGTH} characters long`,
      ),
    );
  }
  return right(true);
}
