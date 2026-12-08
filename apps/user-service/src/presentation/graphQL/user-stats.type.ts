import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class MonthlyRegistrationType {
  @Field({ description: 'Month in YYYY-MM format' })
  month: string;

  @Field(() => Int, { description: 'Number of registrations in this month' })
  count: number;
}

@ObjectType()
export class UserStatsType {
  @Field(() => Int, { description: 'Total number of registered users' })
  total: number;

  @Field(() => Int, { description: 'Number of users registered this month' })
  thisMonth: number;

  @Field(() => [MonthlyRegistrationType], {
    description: 'Monthly registration history for the last 6 months',
  })
  registrationsByMonth: MonthlyRegistrationType[];
}
