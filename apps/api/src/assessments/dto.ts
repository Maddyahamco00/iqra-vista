import { AssessmentType, StudentLevel } from '@prisma/client';
import { IsEnum, IsInt, IsObject, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateAssessmentDto {
  @IsOptional()
  @IsString()
  studentId?: string;

  @IsEnum(AssessmentType)
  type: AssessmentType;

  @IsOptional()
  @IsEnum(StudentLevel)
  levelAssigned?: StudentLevel;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  score?: number;

  @IsOptional()
  @IsObject()
  feedback?: Record<string, unknown>;
}
