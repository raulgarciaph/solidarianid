import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { CauseEntity, CauseSchema } from './cause.schema';
import { AdminEntity, AdminSchema } from './admins.schema';
import { UserEntity, UserSchema } from './user.schema';

export type CommunityDocument = HydratedDocument<CommunityEntity>;

@Schema({ timestamps: true })
export class CommunityEntity {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ required: true, unique: true })
  name: string;

  @Prop()
  description: string;

  @Prop()
  ubi: string;

  @Prop()
  creationYear: Date;

  @Prop({ default: true })
  active: boolean;

  @Prop()
  bannerUrl: string;

  @Prop({ type: [CauseSchema], default: [] })
  causes: CauseEntity[];

  @Prop({ type: [AdminSchema], default: [] })
  admins: AdminEntity[];

  @Prop({ type: [UserSchema], default: [] })
  members: UserEntity[];
}

export const CommunitySchema = SchemaFactory.createForClass(CommunityEntity);
CommunitySchema.set('_id', false);
