import { ObjectType, Field, ID, Int, registerEnumType } from '@nestjs/graphql';

export enum ActionTypeEnum {
  IN_PERSON = 'IN_PERSON',
  REMOTE = 'REMOTE',
  DONATION = 'DONATION',
  OTHER = 'OTHER',
}

registerEnumType(ActionTypeEnum, { name: 'ActionTypeEnum' });

@ObjectType()
export class ActionType {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field() description: string;
  @Field({ nullable: true }) ubi?: string;
  @Field(() => ActionTypeEnum) type: ActionTypeEnum;
  @Field() startDate: string;
  @Field() endDate: string;
  @Field(() => Int, { defaultValue: 0 }) participantCount: number;
}
