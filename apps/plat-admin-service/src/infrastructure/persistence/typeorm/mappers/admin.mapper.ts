import { Admin } from '../../../../domain/aggregates/admin';
import { Email } from '../../../../domain/value-objects/email.vo';
import { Password } from '../../../../domain/value-objects/password.vo';
import { Phone } from '../../../../domain/value-objects/phone.vo';
import { UniqueEntityID } from '@app/shared';
import { ValidationAdminError } from '@app/shared';
import { Either, left, right } from '@app/shared';
import { AdminEntity } from '../entities/admin.entity';

export class AdminMapper {
  static toDomain(entity: AdminEntity): Either<ValidationAdminError, Admin> {
    // Instancia y valida el email
    const emailResult = Email.create(entity.email);
    if (emailResult.isLeft()) {
      return left(
        ValidationAdminError.create(
          `Data corruption (Email): ${emailResult.value.errorMessage}`,
        ),
      );
    }

    // Instancia y valida password
    const passwordResult = Password.create(entity.password);
    if (passwordResult.isLeft()) {
      return left(
        ValidationAdminError.create(
          `Data corruption (Password): ${passwordResult.value.errorMessage}`,
        ),
      );
    }

    // Instancia y valida el teléfono
    const phoneResult = Phone.create(entity.phone);
    if (phoneResult.isLeft()) {
      return left(
        ValidationAdminError.create(
          `Data corruption (Phone): ${phoneResult.value.errorMessage}`,
        ),
      );
    }

    // Instancia del ID
    let id: UniqueEntityID;
    try {
      id = UniqueEntityID.create(entity.id);
    } catch (e) {
      return left(
        ValidationAdminError.create(
          `Data corruption (ID): ${(e as Error).message}`,
        ),
      );
    }

    const admin = Admin.restore(
      {
        email: emailResult.value,
        password: passwordResult.value,
        fullName: entity.fullName,
        phone: phoneResult.value,
        isActive: entity.isActive,
        createdAt: entity.createdAt,
        updatedAt: entity.updatedAt,
        lastConnection: entity.lastConnection,
      },
      id,
    );

    return right(admin);
  }

  static toPersistence(model: Admin): AdminEntity {
    const entity = new AdminEntity();
    entity.id = model.id.toString();
    entity.email = model.email;
    entity.password = model.password;
    entity.fullName = model.fullName;
    entity.phone = model.phone;
    entity.isActive = model.isActive;
    entity.createdAt = model.createdAt;
    entity.updatedAt = model.updatedAt;
    entity.lastConnection = model.lastConnection;

    return entity;
  }
}
