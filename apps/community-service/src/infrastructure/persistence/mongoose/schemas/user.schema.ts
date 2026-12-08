import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ _id: false })
export class UserEntity {
  @Prop({ required: true })
  id: string;

  @Prop({ required: true })
  name: string;
}
export const UserSchema = SchemaFactory.createForClass(UserEntity);
UserSchema.set('_id', false);
