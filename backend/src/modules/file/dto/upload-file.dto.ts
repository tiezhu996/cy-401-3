import { IsEnum, IsOptional, IsString } from 'class-validator';
import { FileType } from '../entity/file.entity';

export class UploadFileDto {
  @IsOptional()
  @IsEnum(FileType)
  type?: FileType;

  @IsOptional()
  @IsString()
  contractId?: string;

  @IsOptional()
  stageIndex?: number;
}
