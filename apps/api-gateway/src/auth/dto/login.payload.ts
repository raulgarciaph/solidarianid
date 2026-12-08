import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class AdminProfilePayload {
  @Field()
  id!: string;

  @Field()
  email!: string;

  @Field()
  fullName!: string;

  @Field()
  phone!: string;

  @Field()
  isActive!: boolean;
}

@ObjectType()
export class LoginPayload {
  @Field()
  accessToken!: string;

  @Field(() => AdminProfilePayload)
  user!: AdminProfilePayload;
}
