import { ObjectType, Field, ID, Int } from '@nestjs/graphql';

@ObjectType()
export class CauseType {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field() description: string;
  @Field({ nullable: true }) ubi?: string;
  @Field(() => [String]) objectives: string[];
  @Field(() => [String]) ods: string[];
  @Field() status: string;
  @Field({ nullable: true }) deadline?: string;
  @Field(() => Int, { defaultValue: 0 }) contributorCount: number;
}
