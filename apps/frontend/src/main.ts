import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { engine } from 'express-handlebars';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  // Especificamos el tipo NestExpressApplication para tener acceso a métodos MVC
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Enable cookie parser BEFORE any routes
  app.use(cookieParser());

  // Usar process.cwd() para obtener el directorio raíz del proyecto (frontend)
  const rootDir = process.cwd();

  // Las carpetas public y views están en la raíz del proyecto frontend
  const publicPath = join(rootDir, 'public');
  const viewsPath = join(rootDir, 'views');

  // Servir archivos estáticos (CSS, JS, imágenes)
  app.useStaticAssets(publicPath);

  // Configuración del motor de plantillas Handlebars con express-handlebars
  app.engine(
    'hbs',
    engine({
      extname: '.hbs',
      defaultLayout: 'main',
      layoutsDir: join(viewsPath, 'layouts'),
      partialsDir: join(viewsPath, 'partials'),
      helpers: {
        // Helper para serializar objetos a JSON (para pasar datos a JavaScript)
        json(context: any) {
          return JSON.stringify(context || {});
        },
        // Helper para formatear fechas
        dateFormat(date: any, format: string) {
          if (!date) return 'N/A';
          const d = new Date(date);
          if (Number.isNaN(d.getTime())) return 'N/A';
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        },
        // Helper para comparar valores
        eq(a: any, b: any) {
          return a === b;
        },
        // Helper para operaciones matemáticas
        add(a: number, b: number) {
          return (a || 0) + (b || 0);
        },
      },
    }),
  );
  app.setBaseViewsDir(viewsPath);
  app.setViewEngine('hbs');

  await app.listen(process.env.FRONTEND_PORT ?? 3005);
  console.log(
    `SolidarianID Frontend ejecutándose en: http://localhost:${process.env.FRONTEND_PORT ?? 3005}`,
  );
}
bootstrap();
