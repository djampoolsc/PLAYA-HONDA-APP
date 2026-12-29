import {
  Module,
  RequestMethod,
  ValidationPipe,
  type MiddlewareConsumer,
  type NestModule,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { TransformInterceptor } from './common/interceptors/transform.interceptor.js';
import { RequestLoggerMiddleware } from './common/middleware/request-logger.middleware.js';
import { appConfig, getAppConfig } from './config/app.config.js';
import { authConfig } from './config/auth.config.js';
import { databaseConfig } from './config/database.config.js';
import { uploadsConfig } from './config/uploads.config.js';
import { validateEnvironment } from './config/validation.config.js';
import { DatabaseModule } from './database/database.module.js';
import { firebaseConfig } from './integrations/firebase/firebase.config.js';
import { FirebaseModule } from './integrations/firebase/firebase.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ComplaintsModule } from './modules/complaints/complaints.module.js';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from './modules/auth/guards/permissions.guard.js';
import { RolesGuard } from './modules/auth/guards/roles.guard.js';
import { HealthModule } from './modules/health/health.module.js';
import { IncidentsModule } from './modules/incidents/incidents.module.js';
import { NewsModule } from './modules/news/news.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { ObservationsModule } from './modules/observations/observations.module.js';
import { SuggestionsModule } from './modules/suggestions/suggestions.module.js';
import { SurveysModule } from './modules/surveys/surveys.module.js';
import { PropertiesModule } from './modules/properties/properties.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { ReservationsModule } from './modules/reservations/reservations.module.js';
import { ReceiptsModule } from './modules/receipts/receipts.module.js';
import { ServicesModule } from './modules/services/services.module.js';
import { UploadsModule } from './modules/uploads/uploads.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { VisitorsModule } from './modules/visitors/visitors.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: [`.env.${process.env.NODE_ENV ?? 'development'}`, '.env'],
      validate: validateEnvironment,
      load: [appConfig, authConfig, databaseConfig, firebaseConfig, uploadsConfig],
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const config = getAppConfig(configService);
        return {
          throttlers: [{ name: 'default', ttl: config.throttleTtlMs, limit: config.throttleLimit }],
          errorMessage: 'Demasiadas solicitudes. Intenta de nuevo más tarde.',
        };
      },
    }),
    DatabaseModule,
    FirebaseModule,
    HealthModule,
    AuthModule,
    UsersModule,
    PropertiesModule,
    PaymentsModule,
    ReceiptsModule,
    ServicesModule,
    VisitorsModule,
    ReservationsModule,
    NewsModule,
    ComplaintsModule,
    ObservationsModule,
    SuggestionsModule,
    SurveysModule,
    IncidentsModule,
    UploadsModule,
    NotificationsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    {
      provide: APP_PIPE,
      useFactory: () =>
        new ValidationPipe({
          whitelist: true,
          forbidNonWhitelisted: true,
          transform: true,
          transformOptions: { enableImplicitConversion: false },
        }),
    },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestLoggerMiddleware).forRoutes({
      path: '{*splat}',
      method: RequestMethod.ALL,
    });
  }
}
