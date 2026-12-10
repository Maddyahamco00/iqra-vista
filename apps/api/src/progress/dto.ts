import { ProgressCategory } from '@prisma/client';
import { IsEnum, IsInt, IsObject, IsOptional, Max, Min } from 'class-validator';

export class CreateProgressDto {
  @IsEnum(ProgressCategory)
  category: ProgressCategory;

  @IsInt()
  @Min(0)
  @Max(100)
  score: number;

  @IsOptional()
  @IsObject()
  details?: Record<string, unknown>;
}
