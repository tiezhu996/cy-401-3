import {
  Controller,
  Get,
  Param,
  Post,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { FileService } from './file.service';
import { FileType } from './entity/file.entity';

@Controller('files')
export class FileController {
  constructor(private readonly fileService: FileService) {}

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @Req() req: Request & { user: { sub: string } },
    @UploadedFile() file: Express.Multer.File,
    @Req() request: Request
  ) {
    const type = (request.body.type as FileType) || FileType.Other;
    const contractId = request.body.contractId as string;
    const stageIndex = request.body.stageIndex
      ? parseInt(request.body.stageIndex as string, 10)
      : undefined;

    return this.fileService.upload(
      req.user.sub,
      file,
      type,
      contractId,
      stageIndex
    );
  }

  @Get('contract/:contractId')
  @UseGuards(JwtAuthGuard)
  findByContract(@Param('contractId') contractId: string) {
    return this.fileService.findByContract(contractId);
  }

  @Get('contract/:contractId/stage/:stageIndex')
  @UseGuards(JwtAuthGuard)
  findByContractAndStage(
    @Param('contractId') contractId: string,
    @Param('stageIndex') stageIndex: number
  ) {
    return this.fileService.findByContractAndStage(contractId, stageIndex);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id') id: string) {
    return this.fileService.findOne(id);
  }

  @Get(':id/download')
  @UseGuards(JwtAuthGuard)
  async download(@Param('id') id: string, @Res() res: Response) {
    const { file, stream } = await this.fileService.getFileStream(id);
    res.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(file.originalName)}"`
    });
    stream.pipe(res);
  }
}
