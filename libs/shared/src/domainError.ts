export interface DomainError {
  errorMessage?: string;
  error?: any;
}

export class UnexpectedError implements DomainError {
  private _error: unknown;

  private constructor(error: unknown) {
    this._error = error;
  }

  get errorMessage() {
    return 'An unexpected error occurred';
  }
  get error() {
    return this._error;
  }

  public static create(err: unknown): UnexpectedError {
    return new UnexpectedError(err);
  }
}

export class ValidationUserError implements DomainError {
  private _msg: string;

  private constructor(msg: string) {
    this._msg = msg;
  }

  get errorMessage() {
    return this._msg;
  }

  public static create(msg: string): ValidationUserError {
    return new ValidationUserError(msg);
  }
}

export class ValidationNameError implements DomainError {
  private _msg: string;

  private constructor(name: string, surname: string, surname2?: string) {
    this._msg = `Name format is invalid: name=${name}, surname=${surname}, surname2=${surname2}`;
  }

  get errorMessage() {
    return this._msg;
  }

  public static create(
    name: string,
    surname: string,
    surname2?: string,
  ): ValidationNameError {
    return new ValidationNameError(name, surname, surname2);
  }
}

export class ValidationEmailError implements DomainError {
  private _msg: string;

  private constructor(email: string) {
    this._msg = `Email format is invalid: ${email}`;
  }

  get errorMessage() {
    return this._msg;
  }

  public static create(email: string): ValidationEmailError {
    return new ValidationEmailError(email);
  }
}

export class ValidationPasswordError implements DomainError {
  private _msg: string;

  private constructor(msg: string) {
    this._msg = msg;
  }

  get errorMessage() {
    return this._msg;
  }

  public static create(msg: string): ValidationPasswordError {
    return new ValidationPasswordError(msg);
  }
}

export class ValidationUserIconError implements DomainError {
  private _msg: string;

  private constructor(msg: string) {
    this._msg = msg;
  }

  get errorMessage() {
    return this._msg;
  }

  public static create(msg: string): ValidationUserIconError {
    return new ValidationUserIconError(msg);
  }
}

export class ValidationAdminError implements DomainError {
  private _msg: string;

  private constructor(msg: string) {
    this._msg = msg;
  }

  get errorMessage() {
    return this._msg;
  }

  public static create(msg: string): ValidationAdminError {
    return new ValidationAdminError(msg);
  }
}

export class ValidationIdError implements DomainError {
  private _msg: string;

  private constructor(id: string) {
    this._msg = `Invalid UUID v4 format: ${id}`;
  }

  get errorMessage() {
    return this._msg;
  }

  public static create(id: string): ValidationIdError {
    return new ValidationIdError(id);
  }
}

export class ValidationPhoneError implements DomainError {
  private _msg: string;

  private constructor(phone: string) {
    this._msg = `Phone format is invalid: ${phone}`;
  }

  get errorMessage() {
    return this._msg;
  }

  public static create(phone: string): ValidationPhoneError {
    return new ValidationPhoneError(phone);
  }
}

export class NotFoundError implements DomainError {
  private _msg: string;

  private constructor(msg?: string) {
    this._msg = msg ?? 'Resource not found';
  }

  get errorMessage() {
    return this._msg;
  }

  public static create(msg?: string): NotFoundError {
    return new NotFoundError(msg);
  }
}

export class NotAuthorizedError implements DomainError {
  private _msg: string;

  private constructor(msg?: string) {
    this._msg = msg ?? 'Unauthorized access';
  }

  get errorMessage() {
    return this._msg;
  }

  public static create(msg?: string): NotAuthorizedError {
    return new NotAuthorizedError(msg);
  }
}

export class ConflictError implements DomainError {
  private _msg: string;

  private constructor(msg: string) {
    this._msg = msg;
  }

  get errorMessage() {
    return this._msg;
  }

  public static create(msg: string): ConflictError {
    return new ConflictError(msg);
  }
}
