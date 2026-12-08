import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
export class CommentType {
  @Field(() => ID)
  id!: string;

  @Field()
  content!: string;

  @Field()
  userID!: string;

  @Field()
  username!: string;

  @Field()
  timestamp!: string;
}
