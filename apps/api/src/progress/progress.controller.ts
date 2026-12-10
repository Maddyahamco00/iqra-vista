import { Controller, Get, Post, Param, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProgressService } from './progress.service';
import { CreateProgressDto } from './dto';

@ApiTags('Progress')
@Controller('progress')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ProgressController {
  constructor(private progressService: ProgressService) {}

  @Get(':studentId')
  @ApiOperation({ summary: 'Get student progress history' })
  async getProgress(@Param('studentId') studentId: string, @Request() req: any) {
    return this.progressService.getProgress(studentId, req.user.userId);
  }

  @Post(':studentId')
  @ApiOperation({ summary: 'Record new progress entry' })
  async recordProgress(
    @Param('studentId') studentId: string,
    @Body() body: CreateProgressDto,
    @Request() req: any,
  ) {
    return this.progressService.recordProgress(studentId, body, req.user.userId);
  }
}
