import { UserRole } from '../enums/role.enum';

export interface ICurrentUser {
  sub: string;
  email: string;
  roles: UserRole[];
}
