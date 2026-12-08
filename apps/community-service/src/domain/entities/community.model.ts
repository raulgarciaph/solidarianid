import { AggregateRoot, DomainEvent, UniqueEntityID } from '../../shared/ddd';
import { Cause } from './cause.model';
import { Admin } from './admin.model';
import { Action } from './action.model';
import { User } from './user.model';
import { Either, left, right } from 'libs/shared/src/either';
import {
  CommunityValidationError,
  BusinessLogicError,
} from '../errors/domain-errors';
import { MemberJoinedCommunityEvent } from '../events/producer/member-joined-community.event';
import { MemberLeftCommunityEvent } from '../events/producer/member-left-community.event';
import { CommunityNameChangedEvent } from '../events/producer/community-name-changed.event';

export interface CommunityProps {
  name: string;
  description: string;
  ubi: string;
  creationYear: Date;
  active: boolean;
  bannerUrl: string;
  admins: Admin[];
  causes: Cause[];
  members: User[];
}

export class Community extends AggregateRoot<CommunityProps> {
  constructor(props: CommunityProps, id?: UniqueEntityID) {
    super(props, id);
  }

  public static create(
    props: CommunityProps,
    id?: UniqueEntityID,
  ): Either<CommunityValidationError, Community> {
    if (!props.name || props.name.trim().length === 0) {
      return left(CommunityValidationError.invalidName());
    }
    if (props.name.length < 5) {
      return left(CommunityValidationError.invalidName());
    }
    if (!props.description || props.description.trim().length === 0) {
      return left(CommunityValidationError.emptyDescription());
    }
    if (props.ubi === null || props.ubi === undefined) {
      return left(CommunityValidationError.invalidLocation());
    }
    if (!props.admins || props.admins.length === 0) {
      return left(CommunityValidationError.noAdmins());
    }
    if (!props.members) {
      props.members = [];
    }

    const community = new Community(props, id);
    return right(community);
  }

  // MEMBERS MANAGEMENT METHODS

  public addMember(member: User): Either<BusinessLogicError, void> {
    if (!this.props.active) {
      return left(BusinessLogicError.communityInactive());
    }
    if (this.props.members.some((m) => m.id === member.id)) {
      return left(BusinessLogicError.memberAlreadyExists());
    }
    this.props.members = [...this.props.members, member];
    this.addDomainEvent(
      new MemberJoinedCommunityEvent(this.id.value, member.id, member.name),
    );
    return right(undefined);
  }

  public removeMember(memberId: string): Either<BusinessLogicError, void> {
    const initialLength = this.props.members.length;
    this.props.members = this.props.members.filter((m) => m.id !== memberId);
    if (this.props.members.length === initialLength) {
      return left(BusinessLogicError.memberNotFound());
    }
    this.addDomainEvent(new MemberLeftCommunityEvent(this.id.value, memberId));
    return right(undefined);
  }

  // CAUSES MANAGEMENT METHODS

  public addCause(cause: Cause): Either<BusinessLogicError, void> {
    if (!this.props.active) {
      return left(BusinessLogicError.communityInactive());
    }
    if (this.props.causes.some((c) => c.name === cause.name)) {
      return left(
        BusinessLogicError.custom('A cause with that name already exists'),
      );
    }
    this.props.causes = [...this.props.causes, cause];
    return right(undefined);
  }

  public removeCause(causeId: string): Either<BusinessLogicError, void> {
    const initialLength = this.props.causes.length;
    this.props.causes = this.props.causes.filter(
      (c) => c.id.toString() !== causeId,
    );
    if (this.props.causes.length === initialLength) {
      return left(
        BusinessLogicError.custom('The cause does not exist in this community'),
      );
    }
    return right(undefined);
  }

  private findCause(causeId: string): Either<BusinessLogicError, Cause> {
    const cause = this.props.causes.find((c) => c.id.toString() === causeId);
    if (!cause) {
      return left(BusinessLogicError.custom('Cause not found'));
    }
    return right(cause);
  }

  // ACTIONS MANAGEMENT METHODS

  public addActionToCause(
    causeId: string,
    action: Action,
  ): Either<BusinessLogicError, void> {
    const causeResult = this.findCause(causeId);
    if (causeResult.isLeft()) return left(causeResult.value);
    const result = causeResult.value.addAction(action);
    return result.isLeft() ? result : right(undefined);
  }
  public removeActionFromCause(
    causeId: string,
    actionId: string,
  ): Either<BusinessLogicError, void> {
    const causeResult = this.findCause(causeId);
    if (causeResult.isLeft()) return left(causeResult.value);
    const result = causeResult.value.removeAction(actionId);
    return result.isLeft() ? result : right(undefined);
  }

  public deactivate(): void {
    this.props.active = false;
  }

  public activate(): void {
    this.props.active = true;
  }

  // GETTERS

  get name(): string {
    return this.props.name;
  }

  get description(): string {
    return this.props.description;
  }

  get ubi(): string {
    return this.props.ubi;
  }

  get creationYear(): Date {
    return this.props.creationYear;
  }

  get active(): boolean {
    return this.props.active;
  }

  get admins(): Admin[] {
    return [...this.props.admins];
  }

  get causes(): Cause[] {
    return [...this.props.causes];
  }

  get members(): User[] {
    return [...this.props.members];
  }

  get bannerUrl(): string {
    return this.props.bannerUrl;
  }

  // ==========================================
  // GESTIÓN DE ADMINISTRADORES
  // ==========================================

  public addAdmin(admin: Admin): Either<BusinessLogicError, void> {
    if (!this.props.active) {
      return left(BusinessLogicError.communityInactive());
    }
    if (this.props.admins.some((a) => a.id === admin.id)) {
      return left(
        BusinessLogicError.custom('User is already an admin of this community'),
      );
    }

    this.props.admins.push(admin);
    return right(undefined);
  }

  public removeAdmin(adminId: string): Either<BusinessLogicError, void> {
    const initialLength = this.props.admins.length;
    if (initialLength === 1) {
      return left(
        BusinessLogicError.custom(
          'Cannot remove the last administrator. Assign another admin first.',
        ),
      );
    }
    this.props.admins = this.props.admins.filter((a) => a.id !== adminId);
    if (this.props.admins.length === initialLength) {
      return left(
        BusinessLogicError.custom('Admin not found in this community'),
      );
    }
    return right(undefined);
  }

  public changeDescription(
    newDescription: string,
  ): Either<BusinessLogicError, void> {
    if (!newDescription || newDescription.trim().length === 0) {
      return left(BusinessLogicError.custom('Description cannot be empty'));
    }
    this.props.description = newDescription;
    return right(undefined);
  }

  public changeName(newName: string): Either<BusinessLogicError, void> {
    if (!newName || newName.length < 5) {
      return left(
        BusinessLogicError.custom(
          'Community Name must be at least 5 characters',
        ),
      );
    }
    this.props.name = newName;
    this.addDomainEvent(new CommunityNameChangedEvent(this.id.value, newName));
    return right(undefined);
  }

  public changeUbi(newUbi: string): Either<BusinessLogicError, void> {
    if (!newUbi || newUbi.trim().length === 0) {
      return left(BusinessLogicError.custom('Location cannot be empty'));
    }
    this.props.ubi = newUbi;
    return right(undefined);
  }

  public changeBannerUrl(
    newBannerUrl: string,
  ): Either<BusinessLogicError, void> {
    if (newBannerUrl && !newBannerUrl.startsWith('http')) {
      return left(
        BusinessLogicError.custom('Banner URL must be a valid HTTP/HTTPS URL'),
      );
    }
    this.props.bannerUrl = newBannerUrl;
    return right(undefined);
  }

  // ==========================================
  // EVENT SOURCING
  // ==========================================

  public applyEvent(event: DomainEvent): void {
    if (event.type === CommunityNameChangedEvent.name) {
      const e = event as CommunityNameChangedEvent;
      this.props.name = e.newName;
    } else if (event.type === MemberJoinedCommunityEvent.name) {
      const e = event as MemberJoinedCommunityEvent;
      const userOrError = User.create({ id: e.memberId, name: e.memberName });
      if (userOrError.isRight()) {
        this.props.members = [...this.props.members, userOrError.value];
      }
    } else if (event.type === MemberLeftCommunityEvent.name) {
      const e = event as MemberLeftCommunityEvent;
      this.props.members = this.props.members.filter(
        (m) => m.id !== e.memberId,
      );
    }
  }

  // Método estático para rehidratar desde un stream de eventos
  public static rehydrate(
    events: DomainEvent[],
    id?: UniqueEntityID,
  ): Community {
    const community = new Community(
      {
        name: '',
        description: '',
        ubi: '',
        creationYear: new Date(0),
        active: true,
        bannerUrl: '',
        admins: [],
        causes: [],
        members: [],
      },
      id,
    );

    for (const event of events) {
      community.applyEvent(event);
    }

    return community;
  }
}
