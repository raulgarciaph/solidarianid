import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ActionSchema, ActionEntity } from './action.schema';
import { CauseStatus, ODS } from '../../../../domain/entities/enums';

@Schema()
export class CauseEntity {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  description: string;

  @Prop({ type: [String], default: [] })
  objectives: string[];

  @Prop({ type: [String], enum: ODS, default: [] })
  ods: ODS[];

  @Prop({
    required: true,
    enum: CauseStatus,
    type: String,
    default: CauseStatus.OPEN,
  })
  status: CauseStatus;

  @Prop({ required: true })
  deadline: Date;

  @Prop()
  ubi: string;

  @Prop({ type: [ActionSchema], default: [] })
  actions: ActionEntity[];
}

export const CauseSchema = SchemaFactory.createForClass(CauseEntity);
CauseSchema.set('_id', false);
