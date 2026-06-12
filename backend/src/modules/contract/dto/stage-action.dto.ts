import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SubmitStageDto {
  @IsNotEmpty()
  stageIndex: number;

  @IsOptional()
  @IsString()
  remark?: string;
}

export class ReviewStageDto {
  @IsNotEmpty()
  stageIndex: number;

  @IsNotEmpty()
  accepted: boolean;

  @IsOptional()
  @IsString()
  comment?: string;
}

export class UploadDeliverableDto {
  @IsNotEmpty()
  stageIndex: number;

  @IsOptional()
  @IsString()
  remark?: string;
}
