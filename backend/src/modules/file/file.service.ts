import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { File, FileType } from './entity/file.entity';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

@Injectable()
export class FileService {
  private readonly uploadDir = path.join(process.cwd(), 'uploads');

  constructor(
    @InjectRepository(File)
    private readonly fileRepository: Repository<File>
  ) {
    this.ensureUploadDir();
  }

  private ensureUploadDir() {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async upload(
    uploaderId: string,
    file: Express.Multer.File,
    type: FileType = FileType.Other,
    contractId?: string,
    stageIndex?: number
  ) {
    const fileExt = path.extname(file.originalname);
    const storedName = `${crypto.randomUUID()}${fileExt}`;
    const filePath = path.join(this.uploadDir, storedName);

    fs.writeFileSync(filePath, file.buffer);

    const fileEntity = this.fileRepository.create({
      originalName: file.originalname,
      storedName,
      path: filePath,
      size: file.size,
      mimeType: file.mimetype,
      type,
      contractId,
      stageIndex,
      uploaderId
    });

    return this.fileRepository.save(fileEntity);
  }

  async findByContract(contractId: string) {
    return this.fileRepository.find({
      where: { contractId },
      order: { createdAt: 'DESC' }
    });
  }

  async findByContractAndStage(contractId: string, stageIndex: number) {
    return this.fileRepository.find({
      where: { contractId, stageIndex },
      order: { createdAt: 'DESC' }
    });
  }

  async findOne(id: string) {
    const file = await this.fileRepository.findOne({ where: { id } });
    if (!file) {
      throw new NotFoundException('File not found');
    }
    return file;
  }

  async getFileStream(id: string) {
    const file = await this.findOne(id);
    if (!fs.existsSync(file.path)) {
      throw new NotFoundException('File not found on disk');
    }
    return {
      file,
      stream: fs.createReadStream(file.path)
    };
  }
}
