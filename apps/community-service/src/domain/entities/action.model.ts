import { Entity, UniqueEntityID } from '@app/shared';
import { ActionType } from './enums';
import { User } from './user.model';
import { Either, left, right } from 'libs/shared/src/either';
import {
  ActionValidationError,
  BusinessLogicError,
} from '../errors/domain-errors';

export interface ActionProps {
  name: string;
  description: string;
  ubi: string;
  type: ActionType;
  startDate: Date;
  endDate: Date;
  participants: User[];
}

export class Action extends Entity<ActionProps> {
  constructor(props: ActionProps, id?: UniqueEntityID) {
    super(props, id);
  }

  public static create(
    props: ActionProps,
    id?: UniqueEntityID,
  ): Either<ActionValidationError, Action> {
    if (!props.name) {
      return left(ActionValidationError.invalidName());
    }
    if (!props.type) {
      return left(ActionValidationError.invalidType());
    }

    if (props.endDate < props.startDate) {
      return left(ActionValidationError.invalidDateRange());
    }

    if (!props.participants) {
      props.participants = [];
    }

    return right(new Action(props, id));
  }

  public addParticipant(user: User): Either<BusinessLogicError, void> {
    if (this.props.participants.some((p) => p.id === user.id)) {
      return left(BusinessLogicError.userAlreadyParticipant());
    }
    this.props.participants.push(user);
    return right(undefined);
  }

  public removeParticipant(userId: string): Either<BusinessLogicError, void> {
    const initialLength = this.props.participants.length;
    this.props.participants = this.props.participants.filter(
      (p) => p.id !== userId,
    );
    if (this.props.participants.length === initialLength) {
      return left(
        BusinessLogicError.custom('User not found in this action participants'),
      );
    }
    return right(undefined);
  }

  get name(): string {
    return this.props.name;
  }

  get description(): string {
    return this.props.description;
  }

  get ubi(): string {
    return this.props.ubi;
  }

  get type(): ActionType {
    return this.props.type;
  }

  get startDate(): Date {
    return this.props.startDate;
  }

  get endDate(): Date {
    return this.props.endDate;
  }

  get participants(): User[] {
    return [...this.props.participants];
  }
}
