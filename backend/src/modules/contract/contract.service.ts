import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContractStatus } from '../../common/enums/contract-status.enum';
import { RequirementStatus } from '../../common/enums/requirement-status.enum';
import { Requirement } from '../requirement/entity/requirement.entity';
import {
  Contract,
  ContractStage,
  StageAcceptanceStatus,
  DeliverableFile,
  AcceptanceRecord
} from './entity/contract.entity';
import { CreateContractDto } from './dto/create-contract.dto';
import { ReviewStageDto } from './dto/stage-action.dto';
import { FileService } from '../file/file.service';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class ContractService {
  constructor(
    @InjectRepository(Contract)
    private readonly contractRepository: Repository<Contract>,
    @InjectRepository(Requirement)
    private readonly requirementRepository: Repository<Requirement>,
    private readonly fileService: FileService,
    private readonly notificationService: NotificationService
  ) {}

  async findAll() {
    return this.contractRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findMine(userId: string) {
    return this.contractRepository.find({
      where: [{ buyerId: userId }, { freelancerId: userId }],
      order: { createdAt: 'DESC' }
    });
  }

  async findOne(id: string) {
    const contract = await this.contractRepository.findOne({ where: { id } });
    if (!contract) {
      throw new NotFoundException('Contract not found');
    }
    return contract;
  }

  async create(buyerId: string, dto: CreateContractDto) {
    const requirement = await this.requirementRepository.findOne({ where: { id: dto.requirementId } });
    if (!requirement) {
      throw new NotFoundException('Requirement not found');
    }

    const stages: ContractStage[] = dto.stages.map(stage => ({
      ...stage,
      completed: false,
      deliverables: [],
      acceptance: { status: StageAcceptanceStatus.Pending },
      submittedAt: undefined,
      completedAt: undefined
    }));

    const contract = this.contractRepository.create({
      ...dto,
      contractNo: `CY-${Date.now()}`,
      buyerId,
      stages,
      status: ContractStatus.PendingSign
    });
    return this.contractRepository.save(contract);
  }

  async sign(id: string) {
    const contract = await this.findOne(id);
    contract.status = ContractStatus.Active;
    await this.requirementRepository.update(contract.requirementId, {
      status: RequirementStatus.InProgress,
      winnerId: contract.freelancerId
    });
    return this.contractRepository.save(contract);
  }

  async uploadStageDeliverable(
    contractId: string,
    stageIndex: number,
    uploaderId: string,
    file: Express.Multer.File
  ) {
    const contract = await this.findOne(contractId);

    if (contract.freelancerId !== uploaderId) {
      throw new ForbiddenException('Only the freelancer can upload deliverables');
    }

    if (contract.status !== ContractStatus.Active) {
      throw new BadRequestException('Contract must be active to upload deliverables');
    }

    this.validateStageIndex(contract, stageIndex);
    this.validateStageUnlocked(contract, stageIndex);

    const stage = contract.stages[stageIndex];
    if (stage.acceptance.status === StageAcceptanceStatus.Accepted) {
      throw new BadRequestException('Stage already accepted, cannot upload more deliverables');
    }

    const savedFile = await this.fileService.upload(
      uploaderId,
      file,
      'deliverable' as any,
      contractId,
      stageIndex
    );

    const deliverable: DeliverableFile = {
      fileId: savedFile.id,
      fileName: savedFile.originalName,
      uploadedAt: savedFile.createdAt.toISOString(),
      uploaderId
    };

    stage.deliverables = [...(stage.deliverables || []), deliverable];
    contract.stages = [...contract.stages];

    const updated = await this.contractRepository.save(contract);

    await this.notificationService.notifyDeliverableUploaded(
      contract.buyerId,
      contract.contractNo,
      stage.title,
      contractId,
      stageIndex,
      savedFile.id
    );

    return updated;
  }

  async submitStage(contractId: string, stageIndex: number, freelancerId: string) {
    const contract = await this.findOne(contractId);

    if (contract.freelancerId !== freelancerId) {
      throw new ForbiddenException('Only the freelancer can submit a stage for review');
    }

    if (contract.status !== ContractStatus.Active) {
      throw new BadRequestException('Contract must be active to submit stages');
    }

    this.validateStageIndex(contract, stageIndex);
    this.validateStageUnlocked(contract, stageIndex);

    const stage = contract.stages[stageIndex];

    if (!stage.deliverables || stage.deliverables.length === 0) {
      throw new BadRequestException('Cannot submit a stage without deliverables');
    }

    if (stage.acceptance.status === StageAcceptanceStatus.Submitted) {
      throw new BadRequestException('Stage already submitted for review');
    }

    if (stage.acceptance.status === StageAcceptanceStatus.Accepted) {
      throw new BadRequestException('Stage already accepted');
    }

    stage.acceptance = {
      status: StageAcceptanceStatus.Submitted
    };
    stage.submittedAt = new Date().toISOString();
    contract.stages = [...contract.stages];
    contract.status = ContractStatus.PendingReview;

    const updated = await this.contractRepository.save(contract);

    await this.notificationService.notifyDeliverableUploaded(
      contract.buyerId,
      contract.contractNo,
      stage.title,
      contractId,
      stageIndex,
      stage.deliverables[stage.deliverables.length - 1].fileId
    );

    return updated;
  }

  async reviewStage(
    contractId: string,
    stageIndex: number,
    buyerId: string,
    dto: ReviewStageDto
  ) {
    const contract = await this.findOne(contractId);

    if (contract.buyerId !== buyerId) {
      throw new ForbiddenException('Only the buyer can review stage acceptance');
    }

    this.validateStageIndex(contract, stageIndex);

    const stage = contract.stages[stageIndex];

    if (stage.acceptance.status !== StageAcceptanceStatus.Submitted) {
      throw new BadRequestException('Stage must be in submitted status to review');
    }

    if (dto.accepted) {
      stage.acceptance = {
        status: StageAcceptanceStatus.Accepted,
        reviewedAt: new Date().toISOString(),
        reviewerId: buyerId,
        comment: dto.comment
      };
      stage.completed = true;
      stage.completedAt = new Date().toISOString();

      const nextIndex = stageIndex + 1;
      if (nextIndex < contract.stages.length) {
        contract.stages[nextIndex] = {
          ...contract.stages[nextIndex],
          acceptance: { status: StageAcceptanceStatus.Pending }
        };
      }

      const allCompleted = contract.stages.every(s => s.completed);
      if (allCompleted) {
        contract.status = ContractStatus.Completed;
        await this.requirementRepository.update(contract.requirementId, {
          status: RequirementStatus.Completed
        });
        await this.notificationService.notifyContractCompleted(
          contract.freelancerId,
          contract.contractNo,
          contractId
        );
      } else {
        contract.status = ContractStatus.Active;
      }

      await this.notificationService.notifyDeliverableAccepted(
        contract.freelancerId,
        contract.contractNo,
        stage.title,
        contractId,
        stageIndex
      );

      await this.notificationService.notifyStageCompleted(
        contract.buyerId,
        contract.contractNo,
        stage.title,
        contractId,
        stageIndex
      );
    } else {
      stage.acceptance = {
        status: StageAcceptanceStatus.Rejected,
        reviewedAt: new Date().toISOString(),
        reviewerId: buyerId,
        comment: dto.comment
      };

      contract.status = ContractStatus.Active;

      await this.notificationService.notifyDeliverableRejected(
        contract.freelancerId,
        contract.contractNo,
        stage.title,
        contractId,
        stageIndex,
        dto.comment || '未提供原因'
      );
    }

    contract.stages = [...contract.stages];
    return this.contractRepository.save(contract);
  }

  async getStageFiles(contractId: string, stageIndex: number) {
    await this.findOne(contractId);
    return this.fileService.findByContractAndStage(contractId, stageIndex);
  }

  async complete(id: string) {
    const contract = await this.findOne(id);
    contract.status = ContractStatus.Completed;
    contract.stages = contract.stages.map(stage => ({ ...stage, completed: true }));
    await this.requirementRepository.update(contract.requirementId, {
      status: RequirementStatus.Completed
    });
    return this.contractRepository.save(contract);
  }

  async terminate(id: string) {
    const contract = await this.findOne(id);
    contract.status = ContractStatus.Terminated;
    return this.contractRepository.save(contract);
  }

  private validateStageIndex(contract: Contract, stageIndex: number) {
    if (stageIndex < 0 || stageIndex >= contract.stages.length) {
      throw new BadRequestException(`Invalid stage index: ${stageIndex}`);
    }
  }

  private validateStageUnlocked(contract: Contract, stageIndex: number) {
    if (stageIndex === 0) return;

    const previousStage = contract.stages[stageIndex - 1];
    if (!previousStage.completed) {
      throw new BadRequestException(
        `Previous stage "${previousStage.title}" must be completed before this stage can be started`
      );
    }
  }
}
