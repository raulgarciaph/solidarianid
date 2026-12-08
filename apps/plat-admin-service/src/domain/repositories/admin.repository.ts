import { UniqueEntityID } from '@app/shared';
import { Admin } from '../aggregates/admin';

export interface AdminRepository {
  // Save or update an Admin.
  save(admin: Admin): Promise<void>;
  // Get a list of all Admins.
  findAll(): Promise<Admin[]>;
  // Search admin by Email
  findByEmail(email: string): Promise<Admin | null>;
  // Search admin by id
  findById(id: string | UniqueEntityID): Promise<Admin | null>;
  // Update last connection
  updateLastConnection(id: string | UniqueEntityID): Promise<void>;
}
