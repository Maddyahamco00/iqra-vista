import { Controller, Get, Post, Param, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AssessmentsService } from './assessments.service';
import { CreateAssessmentDto } from './dto';

@ApiTags('Assessments')
@Controller('assessments')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AssessmentsController {
  constructor(private assessmentsService: AssessmentsService) {}

  @Get(':studentId')
  @ApiOperation({ summary: 'Get student assessment history' })
  async findByStudent(@Param('studentId') studentId: string, @Request() req: any) {
    return this.assessmentsService.findByStudent(studentId, req.user.userId);
  }

  @Post()
  @ApiOperation({ summary: 'Create new assessment record' })
  async create(@Body() data: CreateAssessmentDto, @Request() req: any) {
    return this.assessmentsService.create(data, req.user.userId);
  }
}
