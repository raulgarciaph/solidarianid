import { ValueObject } from '@app/shared';
import { Either, left, right } from 'libs/shared/src/either';
import { ValidationError } from '../errors/domain-errors';

export interface UserProps {
  id: string;
  name: string;
}

export class User extends ValueObject<UserProps> {
  constructor(props: UserProps) {
    super(props);
  }

  public static create(props: UserProps): Either<ValidationError, User> {
    if (!props.id || props.id.trim().length === 0) {
      return left(ValidationError.create('The user ID is mandatory'));
    }
    if (!props.name || props.name.trim().length === 0) {
      return left(ValidationError.create('The user name is mandatory'));
    }
    return right(new User(props));
  }

  get name(): string {
    return this.props.name;
  }

  get id(): string {
    return this.props.id;
  }
}
