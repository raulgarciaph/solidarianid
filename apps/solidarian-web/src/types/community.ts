export enum CauseStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
}

export enum ActionType {
  ONLINE = 'ONLINE',
  PRESENCIAL = 'PRESENCIAL',
  HIBRIDA = 'HIBRIDA',
}

export enum ODS {
  ODS1 = 'ODS1',
  ODS2 = 'ODS2',
  ODS3 = 'ODS3',
  ODS4 = 'ODS4',
  ODS5 = 'ODS5',
  ODS6 = 'ODS6',
  ODS7 = 'ODS7',
  ODS8 = 'ODS8',
  ODS9 = 'ODS9',
  ODS10 = 'ODS10',
  ODS11 = 'ODS11',
  ODS12 = 'ODS12',
  ODS13 = 'ODS13',
  ODS14 = 'ODS14',
  ODS15 = 'ODS15',
  ODS16 = 'ODS16',
  ODS17 = 'ODS17',
}

export const ODS_LABELS: Record<ODS, string> = {
  [ODS.ODS1]: 'Fin de la pobreza',
  [ODS.ODS2]: 'Hambre cero',
  [ODS.ODS3]: 'Salud y bienestar',
  [ODS.ODS4]: 'Educación de calidad',
  [ODS.ODS5]: 'Igualdad de género',
  [ODS.ODS6]: 'Agua limpia y saneamiento',
  [ODS.ODS7]: 'Energía asequible y no contaminante',
  [ODS.ODS8]: 'Trabajo decente y crecimiento económico',
  [ODS.ODS9]: 'Industria, innovación e infraestructura',
  [ODS.ODS10]: 'Reducción de las desigualdades',
  [ODS.ODS11]: 'Ciudades y comunidades sostenibles',
  [ODS.ODS12]: 'Producción y consumo responsables',
  [ODS.ODS13]: 'Acción por el clima',
  [ODS.ODS14]: 'Vida submarina',
  [ODS.ODS15]: 'Vida de ecosistemas terrestres',
  [ODS.ODS16]: 'Paz, justicia e instituciones sólidas',
  [ODS.ODS17]: 'Alianzas para lograr los objetivos',
};

export interface CommunityMember {
  id: string;
  username: string;
  avatarUrl?: string;
  isAdmin: boolean;
}

export interface Action {
  id: string;
  name: string;
  description: string;
  type: ActionType;
  startDate: string;
  endDate: string;
  location: string;
  participantCount: number;
}

export interface Cause {
  id: string;
  name: string;
  description: string;
  location: string;
  objectives: string[];
  status: CauseStatus;
  deadline?: string;
  odsGoals: ODS[];
  actions: Action[];
  contributorCount: number;
}

export interface Community {
  id: string;
  name: string;
  description: string;
  ubi: string;
  creationYear: number;
  active: boolean;
  bannerUrl?: string;
  memberCount: number;
  members: CommunityMember[];
  causes: Cause[];
}
