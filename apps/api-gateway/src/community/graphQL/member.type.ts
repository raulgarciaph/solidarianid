import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
export class CommunityMemberType {
  @Field(() => ID) id: string;
  @Field() username: string;
  @Field({ defaultValue: false }) isAdmin: boolean;
}
