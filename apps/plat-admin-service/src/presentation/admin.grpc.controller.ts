import { Controller } from '@nestjs/common';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { AdminsService } from '../application/services/admins.service';

interface LoginRequest {
  email: string;
  password: string;
}

@Controller()
export class AdminGrpcController {
  constructor(private readonly adminsService: AdminsService) {}

  @GrpcMethod('AdminService', 'Login')
  async login(data: LoginRequest) {
    const validated = await this.adminsService.validateAdmin({
      email: data.email,
      password: data.password,
    });

    if (validated.isLeft()) {
      throw new RpcException({
        code: status.UNAUTHENTICATED,
        message: validated.value.errorMessage,
      });
    }

    const admin = validated.value;
    const { access_token } = await this.adminsService.login(admin);

    return {
      accessToken: access_token,
      user: {
        id: admin.id.toString(),
        email: admin.email,
        fullName: admin.fullName,
        phone: admin.phone,
        isActive: admin.isActive,
      },
    };
  }
}
