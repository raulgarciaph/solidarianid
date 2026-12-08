import { Metadata } from '@grpc/grpc-js';
import { ICurrentUser } from './current-user.interface';

export interface IAuthRequest extends Request {
  user?: ICurrentUser;
  grpcMetadata?: Metadata;
}
