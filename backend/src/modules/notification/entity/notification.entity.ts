import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn
} from 'typeorm';
import { User } from '../../user/entity/user.entity';

export enum NotificationType {
  DeliverableUploaded = 'deliverable_uploaded',
  DeliverableAccepted = 'deliverable_accepted',
  DeliverableRejected = 'deliverable_rejected',
  StageCompleted = 'stage_completed',
  ContractCompleted = 'contract_completed'
}

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: NotificationType })
  type: NotificationType;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  content?: string;

  @Column()
  recipientId: string;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'recipientId' })
  recipient: User;

  @Column({ type: 'varchar', length: 36, nullable: true })
  contractId?: string | null;

  @Column({ type: 'int', nullable: true })
  stageIndex?: number | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  fileId?: string | null;

  @Column({ default: false })
  read: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
