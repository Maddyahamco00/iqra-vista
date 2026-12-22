import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class DashboardProgressPoint {
  @ApiProperty() date: string;
  @ApiProperty() score: number;
  @ApiProperty() category: string;
}

export class DashboardBreakdownItem {
  @ApiProperty() label: string;
  @ApiProperty() value: number;
  @ApiProperty() color: string;
}

export class StudentDashboardResponseDto {
  @ApiProperty() name: string;
  @ApiProperty() level: string;
  @ApiProperty() currentStreak: number;
  @ApiProperty() longestStreak: number;
  @ApiProperty() totalLessons: number;
  @ApiProperty() completedLessons: number;
  @ApiProperty() practiceMinutes: number;
  @ApiProperty() accuracy: number;
  @ApiProperty({ enum: ['up', 'down', 'stable'] }) accuracyTrend: 'up' | 'down' | 'stable';
  @ApiProperty({ nullable: true }) lastActiveAt: string | null;
  @ApiProperty({ type: [DashboardProgressPoint] }) recentProgress: DashboardProgressPoint[];
  @ApiProperty({ type: [DashboardBreakdownItem] }) progressBreakdown: DashboardBreakdownItem[];
  @ApiProperty() overallScore: number;
}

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
