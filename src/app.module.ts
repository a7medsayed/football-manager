import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { TeamsModule } from './teams/teams.module';
import { TransfersModule } from './transfers/transfers.module';
import { User } from './entities/user.entity';
import { Team } from './entities/team.entity';
import { Player } from './entities/player.entity';
import { Transfer } from './entities/transfer.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'football-manager.db',
      entities: [User, Team, Player, Transfer],
      synchronize: true, // Auto-create tables (for development)
    }),
    AuthModule,
    TeamsModule,
    TransfersModule,
  ],
})
export class AppModule {}
