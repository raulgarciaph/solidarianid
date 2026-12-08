import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class BackendService {
  private readonly communityServiceUrl: string;
  private readonly adminServiceUrl: string;
  private readonly userServiceUrl: string;

  constructor(private readonly httpService: HttpService) {
    this.communityServiceUrl = process.env.COMMUNITY_SERVICE_URL!;
    this.adminServiceUrl = process.env.ADMIN_SERVICE_URL!;
    this.userServiceUrl = process.env.USER_SERVICE_URL!;

    if (
      !this.communityServiceUrl ||
      !this.adminServiceUrl ||
      !this.userServiceUrl
    ) {
      throw new Error(
        'Missing required backend service URLs. Check COMMUNITY_SERVICE_URL, ADMIN_SERVICE_URL, USER_SERVICE_URL environment variables.',
      );
    }
  }

  async getAdministrators() {
    try {
      const { data } = await lastValueFrom(
        this.httpService.get(`${this.adminServiceUrl}/admins`),
      );
      return data || [];
    } catch (error) {
      console.error('Error al obtener administradores:', error.message);
      return [];
    }
  }

  async getAdminStats() {
    try {
      const { data } = await lastValueFrom(
        this.httpService.get(`${this.adminServiceUrl}/admins`),
      );
      const admins = data || [];
      const now = new Date();
      const thisMonth = admins.filter((a: any) => {
        const created = new Date(a.createdAt);
        return (
          created.getMonth() === now.getMonth() &&
          created.getFullYear() === now.getFullYear()
        );
      }).length;

      return { total: admins.length, thisMonth };
    } catch (error) {
      console.error('Error al obtener estadísticas de admins:', error.message);
      return { total: 0, thisMonth: 0 };
    }
  }

  async getCommunities() {
    try {
      const { data } = await lastValueFrom(
        this.httpService.get(`${this.communityServiceUrl}/communities`),
      );
      return data || [];
    } catch (error) {
      console.error('Error al obtener comunidades:', error.message);
      return [];
    }
  }

  async getCommunityStats() {
    try {
      const { data } = await lastValueFrom(
        this.httpService.get(`${this.communityServiceUrl}/communities/stats`),
      );
      return (
        data || {
          communities: 0,
          causes: 0,
          actions: 0,
          members: 0,
          odsCounts: {},
        }
      );
    } catch (error) {
      console.error(
        'Error al obtener estadísticas de comunidades:',
        error.message,
      );
      return {
        communities: 0,
        causes: 0,
        actions: 0,
        members: 0,
        odsCounts: {},
      };
    }
  }

  async getUsers() {
    try {
      const { data } = await lastValueFrom(
        this.httpService.get(`${this.userServiceUrl}/users`),
      );
      return data || [];
    } catch (error) {
      console.error('Error al obtener usuarios:', error.message);
      return [];
    }
  }

  async getUserStats() {
    try {
      const { data } = await lastValueFrom(
        this.httpService.get(`${this.userServiceUrl}/users/stats`),
      );
      return (
        data || {
          total: 0,
          thisMonth: 0,
          registrationsByMonth: [],
        }
      );
    } catch (error) {
      console.error(
        'Error al obtener estadísticas de usuarios:',
        error.message,
      );
      return {
        total: 0,
        thisMonth: 0,
        registrationsByMonth: [],
      };
    }
  }

  async registerAdministrator(data: {
    fullName: string;
    email: string;
    password?: string;
    phone?: string;
  }) {
    const adminData = {
      fullName: data.fullName,
      email: data.email,
      password: data.password || 'Admin@123456',
      phone: data.phone || '+34600000000',
    };

    try {
      const { data: response } = await lastValueFrom(
        this.httpService.post(`${this.adminServiceUrl}/admins`, adminData),
      );
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al registrar administrador:', error.message);
      return {
        success: false,
        error:
          error.response?.data?.message || 'Error al registrar administrador',
      };
    }
  }

  async loginAdministrator(credentials: { email: string; password: string }) {
    try {
      const { data: response } = await lastValueFrom(
        this.httpService.post(`${this.adminServiceUrl}/admins/login`, {
          email: credentials.email,
          password: credentials.password,
        }),
      );
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al autenticar administrador:', error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Credenciales inválidas',
      };
    }
  }

  async getDashboardData() {
    try {
      const [adminStats, communityStats, userStats] = await Promise.all([
        this.getAdminStats(),
        this.getCommunityStats(),
        this.getUserStats(),
      ]);

      return {
        administrators: adminStats,
        communities: communityStats,
        users: userStats,
        timestamp: new Date(),
      };
    } catch (error) {
      console.error('Error al obtener datos del dashboard:', error.message);
      return {
        administrators: { total: 0 },
        communities: { total: 0 },
        users: { total: 0 },
        timestamp: new Date(),
      };
    }
  }

  async getCommunityRequests(authToken: string) {
    try {
      const { data } = await lastValueFrom(
        this.httpService.get(`${this.adminServiceUrl}/community-requests`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
      );
      return { success: true, data: data || [] };
    } catch (error) {
      console.error(
        'Error al obtener solicitudes de comunidad:',
        error.message,
      );
      return {
        success: false,
        error: error.response?.data?.message || 'Error al obtener solicitudes',
        data: [],
      };
    }
  }

  async approveCommunityRequest(id: string, authToken: string) {
    try {
      const { data } = await lastValueFrom(
        this.httpService.patch(
          `${this.adminServiceUrl}/community-requests/${id}/approve`,
          {},
          {
            headers: { Authorization: `Bearer ${authToken}` },
          },
        ),
      );
      return { success: true, data };
    } catch (error) {
      console.error('Error al aprobar solicitud:', error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Error al aprobar la solicitud',
      };
    }
  }

  async rejectCommunityRequest(id: string, reason: string, authToken: string) {
    try {
      const { data } = await lastValueFrom(
        this.httpService.patch(
          `${this.adminServiceUrl}/community-requests/${id}/reject`,
          { reason },
          { headers: { Authorization: `Bearer ${authToken}` } },
        ),
      );
      return { success: true, data };
    } catch (error) {
      console.error('Error al rechazar solicitud:', error.message);
      return {
        success: false,
        error:
          error.response?.data?.message || 'Error al rechazar la solicitud',
      };
    }
  }
}
