import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  // BORRAMOS EL CONSTRUCTOR QUE PIDE NEO4J Y REDIS
  // constructor(...) {}

  getHello(): string {
    return 'Hello World!';
  }
}
