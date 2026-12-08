import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity()
export class PasswordEntity {
  @PrimaryColumn()
  email: string;

  @Column({ nullable: false })
  hash: string;

  @Column({ nullable: false })
  salt: string;

  constructor(email: string, hash: string, salt: string) {
    this.email = email;
    this.hash = hash;
    this.salt = salt;
  }

  public get userEmail(): string {
    return this.email;
  }

  public get passwordHash(): string {
    return this.hash;
  }

  public get passwordSalt(): string {
    return this.salt;
  }
}
