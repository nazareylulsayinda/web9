// Öğrenci: Eylül - 2021XXX
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global exception filters (RFC 7807)
  app.useGlobalFilters(new AllExceptionsFilter(), new HttpExceptionFilter());

  // CORS
  app.enableCors();

  await app.listen(3000);
  console.log('🚀 NestJS CampusConnect running on http://localhost:3000');
  console.log('📊 GraphQL Playground: http://localhost:3000/graphql');
}
bootstrap();
