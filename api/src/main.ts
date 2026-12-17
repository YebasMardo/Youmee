import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { resolve } from 'node:path';
import helmet from 'helmet';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true, // Stripe signs the exact bytes of the webhook body
  });
  const config = app.get(ConfigService);
  app.setGlobalPrefix('api');
  app.use(
    helmet({
      // the Angular app (another origin) must be allowed to display car images
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(cookieParser()); // fills req.cookies
  app.enableCors({
    origin: config.getOrThrow<string>('CORS_ORIGIN'),
    credentials: true, // cookies allowed
  });
  // uploaded car images: /uploads/cars/<carId>/<file> (outside the /api prefix)
  app.useStaticAssets(
    resolve(process.cwd(), config.getOrThrow<string>('UPLOAD_DIR')),
    { prefix: '/uploads/', index: false },
  );
  const swagger = new DocumentBuilder()
    .setTitle('Youmee API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(
    'api/docs',
    app,
    cleanupOpenApiDoc(SwaggerModule.createDocument(app, swagger)), // zod schemas -> OpenAPI
  );
  await app.listen(config.getOrThrow<number>('PORT'));
}
bootstrap();
