import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ActionType } from '../../../../domain/aggregates/action-request';
import { RequestStatus } from '../../../../domain/aggregates/community-request';
import { AdminEntity } from './admin.entity';

@Entity('action_requests')
export class ActionRequestEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'requester_id' })
  requesterId: string;

  @Column({ name: 'requester_name' })
  requesterName: string;

  @Column({ name: 'requester_email' })
  requesterEmail: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column()
  location: string;

  @Column({ type: 'enum', enum: ActionType })
  type: ActionType;

  @Column()
  startDate: Date;

  @Column()
  endDate: Date;

  @Column({
    type: 'enum',
    enum: RequestStatus,
    default: RequestStatus.PENDING,
  })
  status: RequestStatus;

  @Column({ name: 'reviewed_by', nullable: true })
  reviewerId: string | null;

  @ManyToOne(() => AdminEntity, { nullable: true })
  @JoinColumn({ name: 'reviewed_by' })
  reviewer: AdminEntity | null;

  @Column({ name: 'reviewer_name', type: 'varchar', nullable: true })
  reviewerName: string | null;

  @Column({
    type: 'text',
    name: 'rejecting_reason',
    nullable: true,
  })
  rejectionReason: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
