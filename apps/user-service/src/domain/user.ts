import { AggregateRoot, UniqueEntityID } from '@app/shared';
import { Email } from './email';
import { Name } from './name';
import { ValidationUserError } from '@app/shared';
import { Either, left, right } from '@app/shared';

const USERNAMEREGEX = /^(?=[a-zA-Z0-9._]{8,40}$)(?!.*[_.]{2})[^_.].*[^_.]$/;

export interface UserProps {
  name: Name;
  username: string;
  email: Email;
  userIconUrl?: string;
  birthdate: Date;
}
export class User extends AggregateRoot<UserProps> {
  constructor(props: UserProps, id?: UniqueEntityID) {
    super(props, id);
  }

  static create(
    name: string,
    surname: string,
    email: string,
    birthdate: Date,
    username: string,
    surname2?: string,
    userIconUrl?: string,
    id?: UniqueEntityID,
  ): Either<ValidationUserError, User> {
    const userNameResult = Name.create(name, surname, surname2);
    if (userNameResult.isLeft()) {
      return left(
        ValidationUserError.create(
          userNameResult.value.errorMessage ?? 'Name format is invalid',
        ),
      );
    }

    const userEmailResult = Email.create(email);
    if (userEmailResult.isLeft()) {
      return left(
        ValidationUserError.create(
          userEmailResult.value.errorMessage ?? 'Email format is invalid',
        ),
      );
    }

    const result = validateNotEmpty(birthdate, username);
    if (result.isLeft()) {
      return left(
        ValidationUserError.create(
          result.value.errorMessage ?? 'Validation failed',
        ),
      );
    }
    const formatResult = validatePropsFormat(username);
    if (formatResult.isLeft()) {
      return left(
        ValidationUserError.create(
          formatResult.value.errorMessage ?? 'Validation failed',
        ),
      );
    }

    return right(
      new User(
        {
          name: userNameResult.value,
          email: userEmailResult.value,
          birthdate,
          username,
          userIconUrl,
        },
        id,
      ),
    );
  }

  // getters
  get name(): string {
    return this.props.name.name;
  }

  get surname(): string {
    return this.props.name.surname;
  }

  get surname2(): string | undefined {
    return this.props.name.surname2;
  }

  get email(): string {
    return this.props.email.value;
  }

  get username(): string {
    return this.props.username;
  }

  get birthdate(): Date {
    return this.props.birthdate;
  }

  get userIconUrl(): string | undefined {
    return this.props.userIconUrl;
  }

  // setters
  set name(name: Name) {
    this.props.name = name;
  }

  set email(email: Email) {
    this.props.email = email;
  }

  set username(username: string) {
    if (!username || username.trim().length === 0) {
      throw new Error('Username is required');
    }
    this.props.username = username;
  }

  set birthdate(birthdate: Date) {
    if (!birthdate) {
      throw new Error('Birthdate is required');
    }
    this.props.birthdate = birthdate;
  }

  set userIconUrl(userIconUrl: string | undefined) {
    this.props.userIconUrl = userIconUrl;
  }
}

function validateNotEmpty(
  birthdate: Date,
  username: string,
): Either<ValidationUserError, boolean> {
  if (!username || username.trim().length === 0) {
    return left(ValidationUserError.create('Username is required'));
  }
  if (!birthdate) {
    return left(ValidationUserError.create('Birthdate is required'));
  }
  return right(true);
}

function validatePropsFormat(
  username: string,
): Either<ValidationUserError, boolean> {
  if (!USERNAMEREGEX.test(username)) {
    return left(ValidationUserError.create('Username format is invalid'));
  }
  return right(true);
}
