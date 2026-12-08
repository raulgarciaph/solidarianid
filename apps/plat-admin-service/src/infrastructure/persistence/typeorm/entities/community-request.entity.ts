import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { AdminEntity } from '../entities/admin.entity';
import { RequestStatus } from '../../../../domain/aggregates/community-request';

@Entity('community_requests')
export class CommunityRequestEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', nullable: true })
  ubi: string;

  @Column({ name: 'banner_url', type: 'varchar', nullable: true })
  bannerUrl: string;

  @Column({ name: 'requester_id' })
  requesterId: string;

  @Column({ name: 'requester_name' })
  requesterName: string;

  @Column({ name: 'requester_email' })
  requesterEmail: string;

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
