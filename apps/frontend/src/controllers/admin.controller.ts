import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Render,
  Res,
  Param,
  Headers,
  Req,
} from '@nestjs/common';
import type { Response } from 'express';
import { AdminService } from '../services/admin.service';
import { BackendService } from '../services/backend.service';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly backendService: BackendService,
  ) {}

  @Get('login')
  @Render('admin/login')
  getLogin() {
    return {
      title: 'Ingresar - SolidarianID',
      pageTitle: 'Panel de Administración',
    };
  }

  @Post('login')
  async loginAdmin(@Body() body: any, @Res() res: Response) {
    const validation = this.adminService.validateLogin(body);

    if (!validation.valid) {
      return res.json({
        success: false,
        error: validation.error,
      });
    }

    const result = await this.backendService.loginAdministrator(body);

    if (!result.success) {
      return res.json({
        success: false,
        error: result.error || 'Error al iniciar sesión',
      });
    }

    // Set httpOnly cookie with the token for server-side authentication
    if (result.data?.access_token) {
      res.cookie('auth_token', result.data.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      });
    }

    return res.json({
      success: true,
      message: 'Sesión iniciada correctamente',
      data: result.data,
    });
  }

  @Get('register')
  @Render('admin/register')
  getRegister() {
    return {
      title: 'Registro de Administrador - SolidarianID',
      pageTitle: 'Crear Nuevo Administrador',
    };
  }

  @Post('register')
  async registerAdmin(@Body() body: any, @Res() res: Response) {
    const validation = this.adminService.validateAdmin(body);

    if (!validation.valid) {
      return res.json({
        success: false,
        errors: validation.errors,
      });
    }

    const result = await this.backendService.registerAdministrator(body);
    return res.json(result);
  }

  @Get('dashboard')
  @Render('admin/dashboard')
  async getDashboard() {
    const dashboardData = await this.backendService.getDashboardData();
    const administrators = await this.backendService.getAdministrators();

    return {
      title: 'Panel de Control - SolidarianID',
      pageTitle: 'Bienvenido al Panel',
      stats: dashboardData,
      administrators,
    };
  }

  @Get('community-requests')
  @Render('admin/community-requests')
  async getCommunityRequests(@Headers('authorization') auth: string) {
    return {
      title: 'Solicitudes de Comunidad - SolidarianID',
      pageTitle: 'Solicitudes de Comunidad',
      requests: [],
      stats: { pending: 0, approved: 0, rejected: 0 },
    };
  }

  @Get('community-requests/data')
  // @Render('admin/community-requests')
  async getCommunityRequestsData(
    @Headers('authorization') auth: string,
    @Req() req: any,
    @Res() res: Response,
  ) {
    // Try to get token from Authorization header first, then from cookie
    let token = auth?.replace('Bearer ', '');
    if (!token && req.cookies?.auth_token) {
      token = req.cookies.auth_token;
    }

    if (!token) {
      console.log('❌ No token found');
      return res.status(401).json({ success: false, error: 'Token requerido' });
    }

    const result = await this.backendService.getCommunityRequests(token);

    if (!result.success) {
      return res.status(400).json(result);
    }

    const requests = result.data || [];
    const stats = {
      pending: requests.filter((r: any) => r.status === 'PENDING').length,
      approved: requests.filter((r: any) => r.status === 'APPROVED').length,
      rejected: requests.filter((r: any) => r.status === 'REJECTED').length,
    };

    return res.json({ success: true, requests, stats });
  }

  @Patch('community-requests/:id/approve')
  async approveCommunityRequest(
    @Param('id') id: string,
    @Headers('authorization') auth: string,
    @Req() req: any,
    @Res() res: Response,
  ) {
    let token = auth?.replace('Bearer ', '');
    if (!token && req.cookies?.auth_token) {
      token = req.cookies.auth_token;
    }

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token requerido' });
    }

    const result = await this.backendService.approveCommunityRequest(id, token);
    return res.json(result);
  }

  @Patch('community-requests/:id/reject')
  async rejectCommunityRequest(
    @Param('id') id: string,
    @Body() body: { reason: string },
    @Headers('authorization') auth: string,
    @Req() req: any,
    @Res() res: Response,
  ) {
    let token = auth?.replace('Bearer ', '');
    if (!token && req.cookies?.auth_token) {
      token = req.cookies.auth_token;
    }

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token requerido' });
    }

    const result = await this.backendService.rejectCommunityRequest(
      id,
      body.reason,
      token,
    );
    return res.json(result);
  }
}
