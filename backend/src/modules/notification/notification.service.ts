import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType } from './entity/notification.entity';

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>
  ) {}

  async create(
    type: NotificationType,
    recipientId: string,
    title: string,
    content?: string,
    contractId?: string,
    stageIndex?: number,
    fileId?: string
  ) {
    const notification = this.notificationRepository.create({
      type,
      recipientId,
      title,
      content,
      contractId,
      stageIndex,
      fileId,
      read: false
    });
    return this.notificationRepository.save(notification);
  }

  async findByRecipient(recipientId: string) {
    return this.notificationRepository.find({
      where: { recipientId },
      order: { createdAt: 'DESC' }
    });
  }

  async markAsRead(id: string, recipientId: string) {
    await this.notificationRepository.update(
      { id, recipientId },
      { read: true }
    );
    return this.notificationRepository.findOne({ where: { id } });
  }

  async markAllAsRead(recipientId: string) {
    await this.notificationRepository.update(
      { recipientId, read: false },
      { read: true }
    );
    return { success: true };
  }

  async getUnreadCount(recipientId: string) {
    const count = await this.notificationRepository.count({
      where: { recipientId, read: false }
    });
    return { count };
  }

  async notifyDeliverableUploaded(
    recipientId: string,
    contractNo: string,
    stageTitle: string,
    contractId: string,
    stageIndex: number,
    fileId: string
  ) {
    return this.create(
      NotificationType.DeliverableUploaded,
      recipientId,
      `${contractNo} - ${stageTitle} 阶段交付物已上传`,
      `请及时验收确认该阶段的交付物。`,
      contractId,
      stageIndex,
      fileId
    );
  }

  async notifyDeliverableAccepted(
    recipientId: string,
    contractNo: string,
    stageTitle: string,
    contractId: string,
    stageIndex: number
  ) {
    return this.create(
      NotificationType.DeliverableAccepted,
      recipientId,
      `${contractNo} - ${stageTitle} 阶段验收通过`,
      `该阶段交付物已被确认通过，可继续下一阶段工作。`,
      contractId,
      stageIndex
    );
  }

  async notifyDeliverableRejected(
    recipientId: string,
    contractNo: string,
    stageTitle: string,
    contractId: string,
    stageIndex: number,
    rejectReason: string
  ) {
    return this.create(
      NotificationType.DeliverableRejected,
      recipientId,
      `${contractNo} - ${stageTitle} 阶段验收未通过`,
      `验收未通过，原因：${rejectReason}`,
      contractId,
      stageIndex
    );
  }

  async notifyStageCompleted(
    recipientId: string,
    contractNo: string,
    stageTitle: string,
    contractId: string,
    stageIndex: number
  ) {
    return this.create(
      NotificationType.StageCompleted,
      recipientId,
      `${contractNo} - ${stageTitle} 阶段已完成`,
      `该阶段已顺利完成。`,
      contractId,
      stageIndex
    );
  }

  async notifyContractCompleted(
    recipientId: string,
    contractNo: string,
    contractId: string
  ) {
    return this.create(
      NotificationType.ContractCompleted,
      recipientId,
      `${contractNo} 合同已完成`,
      `恭喜，合同所有阶段已完成，项目顺利交付。`,
      contractId
    );
  }
}
