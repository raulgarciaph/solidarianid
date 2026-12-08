import { InputType, Field, Int } from '@nestjs/graphql';

@InputType()
export class PaginationInput {
  @Field(() => Int, {
    nullable: true,
    defaultValue: 0,
    description: 'Page number (0-based)',
  })
  page?: number;

  @Field(() => Int, {
    nullable: true,
    defaultValue: 10,
    description: 'Number of items per page',
  })
  limit?: number;
}
