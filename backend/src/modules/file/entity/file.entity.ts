import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn
} from 'typeorm';
import { User } from '../../user/entity/user.entity';

export enum FileType {
  Deliverable = 'deliverable',
  Contract = 'contract',
  Other = 'other'
}

@Entity('files')
export class File {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  originalName: string;

  @Column({ length: 255 })
  storedName: string;

  @Column({ length: 500 })
  path: string;

  @Column({ type: 'bigint' })
  size: number;

  @Column({ length: 100 })
  mimeType: string;

  @Column({ type: 'enum', enum: FileType, default: FileType.Other })
  type: FileType;

  @Column({ type: 'varchar', length: 36, nullable: true })
  contractId?: string | null;

  @Column({ type: 'int', nullable: true })
  stageIndex?: number | null;

  @Column()
  uploaderId: string;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'uploaderId' })
  uploader: User;

  @CreateDateColumn()
  createdAt: Date;
}
