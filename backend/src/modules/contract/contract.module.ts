import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Requirement } from '../requirement/entity/requirement.entity';
import { FileModule } from '../file/file.module';
import { NotificationModule } from '../notification/notification.module';
import { ContractController } from './contract.controller';
import { ContractService } from './contract.service';
import { Contract } from './entity/contract.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Contract, Requirement]),
    FileModule,
    NotificationModule
  ],
  controllers: [ContractController],
  providers: [ContractService],
  exports: [ContractService, TypeOrmModule]
})
export class ContractModule { }
