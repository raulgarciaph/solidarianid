import { AggregateRoot, UniqueEntityID } from '@app/shared';
import { Email } from '../value-objects/email.vo';
import { Password } from '../value-objects/password.vo';
import { Phone } from '../value-objects/phone.vo';

export interface AdminProps {
  email: Email;
  password: Password;
  fullName: string;
  phone: Phone;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastConnection: Date | null;
}

export class Admin extends AggregateRoot<AdminProps> {
  get email(): string {
    return this.props.email.value;
  }

  get password(): string {
    return this.props.password.value;
  }

  get fullName(): string {
    return this.props.fullName;
  }

  get phone(): string {
    return this.props.phone.value;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  get lastConnection(): Date | null {
    return this.props.lastConnection;
  }

  public updateFullName(fullName: string): void {
    this.props.fullName = fullName;
    this.props.updatedAt = new Date();
  }

  public updateEmail(email: Email): void {
    this.props.email = email;
    this.props.updatedAt = new Date();
  }

  public updatePhone(phone: Phone): void {
    this.props.phone = phone;
    this.props.updatedAt = new Date();
  }

  public updatePassword(password: Password): void {
    this.props.password = password;
    this.props.updatedAt = new Date();
  }

  private constructor(props: AdminProps, id?: UniqueEntityID) {
    super(props, id);
  }

  public static create(
    props: {
      // External data to create admin
      email: Email;
      password: Password;
      fullName: string;
      phone: Phone;
    },
    id?: UniqueEntityID,
  ): Admin {
    return new Admin(
      {
        email: props.email,
        password: props.password,
        fullName: props.fullName,
        phone: props.phone,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastConnection: null,
      },
      id,
    );
  }

  public static restore(
    props: {
      email: Email;
      password: Password;
      fullName: string;
      phone: Phone;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
      lastConnection: Date | null;
    },
    id: UniqueEntityID,
  ): Admin {
    return new Admin(props, id);
  }

  updateLastConnection(): void {
    this.props.lastConnection = new Date();
  }
}
