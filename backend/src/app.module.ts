import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UsuariosModule } from './contexts/usuarios';
import { AuthModule } from './contexts/auth/auth.module';
import { EjerciciosModule } from './contexts/ejercicios';
import { PlanesModule } from './contexts/planes';
import { SesionesModule } from './contexts/sesiones';
import { ProgresoModule } from './contexts/progreso';
import { AppController } from './app.controller';
import { databaseOptions } from './database/database-options';

@Module({
  controllers: [AppController],
  providers: [],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const isProduction =
          configService.get<string>('NODE_ENV') === 'production';

        return {
          ...databaseOptions(
            configService.get<string>('DATABASE_URL'),
            isProduction,
          ),
          autoLoadEntities: true,
          // Aplica las migraciones pendientes al arrancar (Railway no tiene
          // un paso de deploy aparte para correrlas).
          migrationsRun: true,
        };
      },
      inject: [ConfigService],
    }),
    UsuariosModule,
    AuthModule,
    // EjerciciosModule debe registrarse antes que PlanesModule para
    // que las rutas estaticas (/grupos-musculares, /ejercicios) no sean tapadas
    // por GET /plan-entrenamiento/:id.
    EjerciciosModule,
    PlanesModule,
    SesionesModule,
    ProgresoModule,
  ],
})
export class AppModule {}
