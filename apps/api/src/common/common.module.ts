import { Module, Global } from '@nestjs/common';
import { StudentAccessService } from './student-access.service';

@Global()
@Module({
  providers: [StudentAccessService],
  exports: [StudentAccessService],
})
export class CommonModule {}
