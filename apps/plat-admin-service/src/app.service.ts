import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  returnValue = 'Hello World!';

  getHello(): string {
    return this.returnValue;
  }
}
