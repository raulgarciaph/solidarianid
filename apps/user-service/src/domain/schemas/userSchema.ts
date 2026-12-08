import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type userDocument = HydratedDocument<UserEntity>;
@Schema({ timestamps: true })
export class UserEntity {
  @Prop()
  _id: string;

  @Prop()
  name: string;

  @Prop()
  surname: string;

  @Prop()
  surname2?: string;

  @Prop()
  email: string;

  @Prop()
  username: string;

  @Prop()
  birthdate: Date;

  @Prop()
  userIconUrl?: string;
}

export const UserSchema = SchemaFactory.createForClass(UserEntity);
UserSchema.set('_id', false);
