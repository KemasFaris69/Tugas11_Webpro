import {
    Body,
    Controller,
    HttpCode,
    HttpStatus,
    Post,
    UseGuards,
    ValidationPipe,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../jwt.guard';
import { AiService } from './ai.service';
import { GenerateTaskDto } from './dto/ai.dto';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
    constructor(
        private readonly aiService: AiService,
    ) {}

    @Post('generate-task')
    @HttpCode(HttpStatus.OK)
    @Throttle({
        default: {
            limit: 5,
            ttl: 60000,
        },
    })
    generateTask(
        @Body(new ValidationPipe({
            transform: true,
            whitelist: true,
            forbidNonWhitelisted: true,
        }))
        dto: GenerateTaskDto,
    ) {
        return this.aiService.generateTask(dto.text);
    }
}