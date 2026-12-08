import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../infrastructure/auth/guards/jwt-auth.guard';
import { CurrentAdmin } from '../infrastructure/decorators/current-admin.decorator';
import { Admin } from '../domain/aggregates/admin';
import { CommunityGrpcService } from '../grpc/community-grpc.service';

@ApiTags('Community Queries')
@Controller()
export class CommunityGrpcController {
  constructor(private readonly communityGrpcService: CommunityGrpcService) {}

  @Get('comunities/')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener todas las comunidades' })
  @ApiOkResponse({ description: 'Lista de comunidades obtenida correctamente' })
  async getAllCommunities(@CurrentAdmin() admin: Admin): Promise<any[]> {
    return await this.communityGrpcService.getAllCommunities(
      admin.id.toString(),
    );
  }
}
