import { InputType, Field, ID } from '@nestjs/graphql';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

@InputType()
export class SendCommentInput {
  @Field(() => ID)
  @IsUUID()
  communityId!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  content!: string;
}
