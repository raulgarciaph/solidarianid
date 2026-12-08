import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ _id: false })
export class AdminEntity {
  @Prop({ required: true })
  id: string;

  @Prop({ required: true })
  name: string;
}
export const AdminSchema = SchemaFactory.createForClass(AdminEntity);
AdminSchema.set('_id', false);
