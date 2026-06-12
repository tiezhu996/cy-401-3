import { Body, Controller, Get, Param, Patch, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ContractService } from './contract.service';
import { CreateContractDto } from './dto/create-contract.dto';
import { ReviewStageDto, SubmitStageDto } from './dto/stage-action.dto';

@Controller('contracts')
export class ContractController {
  constructor(private readonly contractService: ContractService) {}

  @Get()
  findAll() {
    return this.contractService.findAll();
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: Request & { user: { sub: string } }) {
    return this.contractService.findMine(req.user.sub);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contractService.findOne(id);
  }

  @Get(':contractId/stages/:stageIndex/files')
  @UseGuards(JwtAuthGuard)
  getStageFiles(
    @Param('contractId') contractId: string,
    @Param('stageIndex') stageIndex: number
  ) {
    return this.contractService.getStageFiles(contractId, Number(stageIndex));
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Req() req: Request & { user: { sub: string } }, @Body() dto: CreateContractDto) {
    return this.contractService.create(req.user.sub, dto);
  }

  @Post(':id/stages/:stageIndex/deliverables')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  uploadDeliverable(
    @Req() req: Request & { user: { sub: string } },
    @Param('id') contractId: string,
    @Param('stageIndex') stageIndex: number,
    @UploadedFile() file: Express.Multer.File
  ) {
    return this.contractService.uploadStageDeliverable(
      contractId,
      Number(stageIndex),
      req.user.sub,
      file
    );
  }

  @Patch(':id/stages/:stageIndex/submit')
  @UseGuards(JwtAuthGuard)
  submitStage(
    @Req() req: Request & { user: { sub: string } },
    @Param('id') contractId: string,
    @Param('stageIndex') stageIndex: number,
    @Body() _dto: SubmitStageDto
  ) {
    return this.contractService.submitStage(contractId, Number(stageIndex), req.user.sub);
  }

  @Patch(':id/stages/:stageIndex/review')
  @UseGuards(JwtAuthGuard)
  reviewStage(
    @Req() req: Request & { user: { sub: string } },
    @Param('id') contractId: string,
    @Param('stageIndex') stageIndex: number,
    @Body() dto: ReviewStageDto
  ) {
    return this.contractService.reviewStage(
      contractId,
      Number(stageIndex),
      req.user.sub,
      dto
    );
  }

  @Patch(':id/sign')
  @UseGuards(JwtAuthGuard)
  sign(@Param('id') id: string) {
    return this.contractService.sign(id);
  }

  @Patch(':id/complete')
  @UseGuards(JwtAuthGuard)
  complete(@Param('id') id: string) {
    return this.contractService.complete(id);
  }

  @Patch(':id/terminate')
  @UseGuards(JwtAuthGuard)
  terminate(@Param('id') id: string) {
    return this.contractService.terminate(id);
  }
}
