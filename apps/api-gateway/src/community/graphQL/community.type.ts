import { ObjectType, Field, ID, Int } from '@nestjs/graphql';

@ObjectType()
export class CommunityType {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field() description: string;
  @Field() ubi: string;
  @Field(() => Int, { nullable: true }) creationYear?: number;
  @Field({ nullable: true }) bannerUrl?: string;
  @Field() active: boolean;
  @Field(() => Int, { defaultValue: 0 }) memberCount: number;
}

@ObjectType()
export class CommunitiesPageType {
  @Field(() => [CommunityType]) communities: CommunityType[];
  @Field(() => Int) page: number;
  @Field(() => Int) limit: number;
  @Field(() => Int) total: number;
  @Field(() => Int) totalPages: number;
}

@ObjectType()
export class SuccessType {
  @Field() success: boolean;
  @Field() message: string;
}

@ObjectType()
export class CommunityStatsType {
  @Field(() => Int) communities: number;
  @Field(() => Int) causes: number;
  @Field(() => Int) actions: number;
  @Field(() => Int) members: number;
}

@ObjectType()
export class CommunityStubType {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field() description: string;
}
