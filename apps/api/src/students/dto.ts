import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateStudentDto {
  @IsOptional()
  @IsInt()
  @Min(3)
  @Max(120)
  age?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  learningGoal?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  preferredTime?: string;
}
