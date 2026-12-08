import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PasswordEntity } from '../../infrastructure/entities/password.entity';
import { Password } from '../../domain/password';
import { Email } from '../../domain/email';
import { Either, left, right } from '@app/shared';
import {
  NotAuthorizedError,
  NotFoundError,
  ValidationEmailError,
  ValidationPasswordError,
} from '@app/shared';

@Injectable()
export class PasswordService {
  constructor(
    @InjectRepository(PasswordEntity)
    private readonly passwordRepository: Repository<PasswordEntity>,
  ) {}

  async createPassword(
    email: string,
    plainText: string,
  ): Promise<Either<ValidationEmailError | ValidationPasswordError, Password>> {
    const passwordDomainResult = Password.create(email);
    if (passwordDomainResult.isLeft()) {
      return left(ValidationEmailError.create(email));
    }
    const passwordDomain = passwordDomainResult.value;
    const passwordSet = await passwordDomain.setPassword(plainText);
    if (passwordSet.isRight()) {
      if (!passwordSet.value) {
        return left(ValidationPasswordError.create('Failed to set password'));
      }
    } else {
      return left(passwordSet.value);
    }
    if (!passwordDomain.hash || !passwordDomain.salt) {
      return left(
        ValidationPasswordError.create('Failed to generate hash or salt'),
      );
    }
    const passwordEntity = new PasswordEntity(
      email,
      passwordDomain.hash,
      passwordDomain.salt,
    );
    await this.passwordRepository.save(passwordEntity);
    return right(passwordDomain);
  }

  async removePassword(email: string): Promise<boolean> {
    await this.passwordRepository.delete({ email });
    return true;
  }

  async validatePassword(
    email: string,
    plainText: string,
  ): Promise<
    Either<NotFoundError | ValidationEmailError | NotAuthorizedError, boolean>
  > {
    const passwordEntity = await this.passwordRepository.findOneBy({
      email,
    });
    if (!passwordEntity) {
      return left(NotFoundError.create(email + ' password not found'));
    }

    const emailResult = Email.create(passwordEntity.email);
    if (emailResult.isLeft()) {
      return left(ValidationEmailError.create(passwordEntity.email));
    }

    const passwordDomain = new Password({
      email: emailResult.value,
      hash: passwordEntity.hash,
      salt: passwordEntity.salt,
    });

    if (await passwordDomain.checkPassword(plainText)) {
      return right(true);
    }
    return left(
      NotAuthorizedError.create(`Invalid password for email: ${email}`),
    );
  }
}
