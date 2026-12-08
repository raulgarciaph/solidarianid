/**
 * Domain error interface that all domain errors must implement
 */
export interface DomainError {
  errorMessage?: string;
  error?: unknown;
}

/**
 * Unexpected error - represents an error that shouldn't occur in normal operation
 */
export class UnexpectedError implements DomainError {
  private _error: unknown;

  private constructor(error: unknown) {
    this._error = error;
  }

  get errorMessage(): string {
    return 'An unexpected error occurred';
  }

  get error(): unknown {
    return this._error;
  }

  public static create(err: unknown): UnexpectedError {
    return new UnexpectedError(err);
  }
}

/**
 * Validation error - represents validation failures in value objects
 */
export class ValidationError implements DomainError {
  private _error: unknown;

  private constructor(error: unknown) {
    this._error = error;
  }

  get errorMessage(): string {
    return 'An unexpected error occurred';
  }

  get error(): unknown {
    return this._error;
  }

  public static create(err: unknown): ValidationError {
    return new ValidationError(err);
  }
}

/**
 * Community-specific validation error
 */
export class CommunityValidationError implements DomainError {
  private readonly _message: string;
  private readonly _error?: unknown;

  private constructor(message: string, error?: unknown) {
    this._message = message;
    this._error = error;
  }

  get errorMessage(): string {
    return this._message;
  }

  get error(): unknown {
    return this._error;
  }

  public static create(
    message: string,
    error?: unknown,
  ): CommunityValidationError {
    return new CommunityValidationError(message, error);
  }

  static invalidName(): CommunityValidationError {
    return new CommunityValidationError(
      'Community Name must be at least 5 characters.',
    );
  }

  static emptyDescription(): CommunityValidationError {
    return new CommunityValidationError('Description cannot be empty.');
  }

  static invalidLocation(): CommunityValidationError {
    return new CommunityValidationError(
      'Location cannot be null or undefined.',
    );
  }

  static noAdmins(): CommunityValidationError {
    return new CommunityValidationError(
      'A community must have at least one administrator.',
    );
  }

  static invalidBannerUrl(): CommunityValidationError {
    return new CommunityValidationError(
      'Banner URL must be a valid HTTP/HTTPS URL.',
    );
  }

  static custom(message: string): CommunityValidationError {
    return new CommunityValidationError(message);
  }
}

/**
 * Cause-specific validation error
 */
export class CauseValidationError implements DomainError {
  private readonly _message: string;
  private readonly _error?: unknown;

  private constructor(message: string, error?: unknown) {
    this._message = message;
    this._error = error;
  }

  get errorMessage(): string {
    return this._message;
  }

  get error(): unknown {
    return this._error;
  }

  public static create(message: string, error?: unknown): CauseValidationError {
    return new CauseValidationError(message, error);
  }

  static invalidName(): CauseValidationError {
    return new CauseValidationError('The cause must have a name');
  }

  static pastDeadline(): CauseValidationError {
    return new CauseValidationError('The deadline cannot be a past date');
  }

  static custom(message: string): CauseValidationError {
    return new CauseValidationError(message);
  }
}

/**
 * Action-specific validation error
 */
export class ActionValidationError implements DomainError {
  private readonly _message: string;
  private readonly _error?: unknown;

  private constructor(message: string, error?: unknown) {
    this._message = message;
    this._error = error;
  }

  get errorMessage(): string {
    return this._message;
  }

  get error(): unknown {
    return this._error;
  }

  public static create(
    message: string,
    error?: unknown,
  ): ActionValidationError {
    return new ActionValidationError(message, error);
  }

  static invalidName(): ActionValidationError {
    return new ActionValidationError('The action must have a name');
  }

  static invalidType(): ActionValidationError {
    return new ActionValidationError('The action type is mandatory');
  }

  static invalidDateRange(): ActionValidationError {
    return new ActionValidationError(
      'The end date cannot be before the start date',
    );
  }

  static custom(message: string): ActionValidationError {
    return new ActionValidationError(message);
  }
}

export class CommentValidationError implements DomainError {
  private readonly _message: string;
  private readonly _error?: unknown;

  private constructor(message: string, error?: unknown) {
    this._message = message;
    this._error = error;
  }

  get errorMessage(): string {
    return this._message;
  }

  get error(): unknown {
    return this._error;
  }

  public static create(
    message: string,
    error?: unknown,
  ): CommentValidationError {
    return new CommentValidationError(message, error);
  }

  static emptyContent(): CommentValidationError {
    return new CommentValidationError('Comment content cannot be empty');
  }

  static emptyUsername(): CommentValidationError {
    return new CommentValidationError('Username cannot be empty');
  }

  static invalidTimestamp(): CommentValidationError {
    return new CommentValidationError('Timestamp must be a valid ISO string');
  }

  public static custom(msg: string): CommentValidationError {
    return new CommentValidationError(msg);
  }
}
/**
 * Not found error - represents when an entity is not found
 */
export class NotFoundError implements DomainError {
  private readonly _message: string;
  private readonly _error?: unknown;

  private constructor(message: string, error?: unknown) {
    this._message = message;
    this._error = error;
  }

  get errorMessage(): string {
    return this._message;
  }

  get error(): unknown {
    return this._error;
  }

  public static create(entityName: string, id?: string): NotFoundError {
    const idPart = id ? ` with id ${id}` : '';
    return new NotFoundError(`${entityName} not found${idPart}`);
  }
}

/**
 * Business logic error - represents violations of business rules
 */
export class BusinessLogicError implements DomainError {
  private readonly _message: string;
  private readonly _error?: unknown;

  private constructor(message: string, error?: unknown) {
    this._message = message;
    this._error = error;
  }

  get errorMessage(): string {
    return this._message;
  }

  get error(): unknown {
    return this._error;
  }

  public static create(message: string, error?: unknown): BusinessLogicError {
    return new BusinessLogicError(message, error);
  }

  static communityInactive(): BusinessLogicError {
    return new BusinessLogicError('Cannot operate on an inactive community');
  }

  static memberAlreadyExists(): BusinessLogicError {
    return new BusinessLogicError('Member already exists in this community');
  }

  static memberNotFound(): BusinessLogicError {
    return new BusinessLogicError('Member not found in this community');
  }

  static causeClosed(): BusinessLogicError {
    return new BusinessLogicError('Cannot add actions to a closed cause');
  }

  static actionDeadlineMismatch(): BusinessLogicError {
    return new BusinessLogicError(
      'The action cannot end after the cause deadline',
    );
  }

  static userAlreadyParticipant(): BusinessLogicError {
    return new BusinessLogicError(
      'User is already a participant in this action',
    );
  }

  static custom(message: string): BusinessLogicError {
    return new BusinessLogicError(message);
  }
}

/**
 * Type alias for common domain errors
 */
export type DomainErrors =
  | ValidationError
  | CommunityValidationError
  | CauseValidationError
  | ActionValidationError
  | NotFoundError
  | BusinessLogicError
  | UnexpectedError;
