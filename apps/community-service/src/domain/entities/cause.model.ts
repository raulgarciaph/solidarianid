import { Entity, UniqueEntityID } from '@app/shared';
import { Action } from './action.model';
import { User } from './user.model';
import { CauseStatus, ODS } from './enums';
import { Either, left, right } from 'libs/shared/src/either';
import {
  CauseValidationError,
  BusinessLogicError,
} from '../errors/domain-errors';

export interface CauseProps {
  name: string;
  description: string;
  ubi: string;
  objectives: string[];
  status: CauseStatus;
  deadline: Date;
  ods: ODS[];
  actions: Action[];
}

export class Cause extends Entity<CauseProps> {
  constructor(props: CauseProps, id?: UniqueEntityID) {
    super(props, id);
  }

  public static create(
    props: CauseProps,
    id?: UniqueEntityID,
  ): Either<CauseValidationError, Cause> {
    if (!props.name) {
      return left(CauseValidationError.invalidName());
    }

    if (props.deadline < new Date()) {
      return left(CauseValidationError.pastDeadline());
    }

    if (!props.status) {
      props.status = CauseStatus.OPEN;
    }
    if (!props.ods || !Array.isArray(props.ods)) {
      props.ods = [];
    }
    return right(new Cause(props, id));
  }

  public addAction(action: Action): Either<BusinessLogicError, void> {
    if (this.props.status === CauseStatus.CLOSED) {
      return left(BusinessLogicError.causeClosed());
    }
    if (action.endDate > this.props.deadline) {
      return left(BusinessLogicError.actionDeadlineMismatch());
    }
    this.props.actions.push(action);
    return right(undefined);
  }

  public removeAction(actionId: string): Either<BusinessLogicError, void> {
    const initialLength = this.props.actions.length;
    this.props.actions = this.props.actions.filter(
      (a) => a.id.toString() !== actionId,
    );
    if (this.props.actions.length === initialLength) {
      return left(BusinessLogicError.custom('Action not found in this cause'));
    }
    return right(undefined);
  }

  public findAction(actionId: string): Action | undefined {
    return this.props.actions.find((a) => a.id.toString() === actionId);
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

  get objectives(): string[] {
    return this.props.objectives;
  }

  get status(): CauseStatus {
    return this.props.status;
  }

  get deadline(): Date {
    return this.props.deadline;
  }

  get ods(): ODS[] {
    return this.props.ods;
  }

  get actions(): Action[] {
    return [...this.props.actions];
  }

  get contributors(): User[] {
    const allParticipants = this.props.actions.flatMap(
      (action) => action.participants,
    );
    const uniqueParticipantsMap = new Map<string, User>();
    allParticipants.forEach((p) => {
      if (!uniqueParticipantsMap.has(p.id)) {
        uniqueParticipantsMap.set(p.id, p);
      }
    });

    return Array.from(uniqueParticipantsMap.values());
  }
}
