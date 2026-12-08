import { ObjectType, Field, ID } from '@nestjs/graphql';
import { UserNameType } from './user-name.type';

@ObjectType()
export class UserType {
  @Field(() => ID, { description: 'The unique identifier of the user' })
  id: string;

  @Field(() => UserNameType, { description: 'The name of the user' })
  name: UserNameType;

  @Field({ description: 'The email address of the user' })
  email: string;

  @Field({ description: 'The unique username of the user' })
  username: string;

  @Field({ description: 'The birthdate of the user in ISO 8601 format' })
  birthdate: string;

  @Field({ nullable: true, description: 'URL of the user icon (optional)' })
  userIconUrl?: string;

  @Field({ nullable: true, description: 'URI of the user resource' })
  location?: string;
}
