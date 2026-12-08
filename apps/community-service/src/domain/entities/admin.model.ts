import { ValueObject } from '@app/shared';
import { Either, left, right } from 'libs/shared/src/either';
import { ValidationError } from '../errors/domain-errors';

export interface AdminProps {
  id: string;
  name: string;
}

export class Admin extends ValueObject<AdminProps> {
  constructor(props: AdminProps) {
    super(props);
  }

  public static create(props: AdminProps): Either<ValidationError, Admin> {
    if (!props.id || props.id.trim().length === 0) {
      return left(ValidationError.create('The administrator ID is mandatory'));
    }
    if (!props.name || props.name.trim().length === 0) {
      return left(
        ValidationError.create('The administrator name is mandatory'),
      );
    }
    return right(new Admin(props));
  }

  get name(): string {
    return this.props.name;
  }

  get id(): string {
    return this.props.id;
  }
}
