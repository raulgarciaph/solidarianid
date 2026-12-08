import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class UserNameType {
  @Field({ description: 'First name of the user' })
  name: string;

  @Field({ description: 'First surname of the user' })
  surname: string;

  @Field({
    nullable: true,
    description: 'Second surname of the user (optional)',
  })
  surname2?: string;
}
