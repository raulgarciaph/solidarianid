import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ActionType } from '../../../../domain/entities/enums';
import { UserEntity, UserSchema } from './user.schema';

@Schema()
export class ActionEntity {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop()
  ubi: string;

  @Prop({ required: true, enum: ActionType, type: String })
  type: ActionType;

  @Prop({ required: true })
  startDate: Date;

  @Prop({ required: true })
  endDate: Date;

  @Prop({ type: [UserSchema], default: [] })
  participants: UserEntity[];
}

export const ActionSchema = SchemaFactory.createForClass(ActionEntity);
ActionSchema.set('_id', false);
