import { Controller, Get, UseGuards, Request, NotFoundException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { TeamsService } from './teams.service';
import { User } from '../entities/user.entity';

interface RequestWithUser extends Request {
  user: User;
}

@Controller('teams')
@UseGuards(AuthGuard('jwt'))
export class TeamsController {
  constructor(private teamsService: TeamsService) {}

  @Get('my-team')
  async getMyTeam(@Request() req: RequestWithUser) {
    const team = await this.teamsService.getTeamByUserId(req.user.id);

    if (!team) {
      // Check if team is still being created
      if (req.user.teamCreationInProgress) {
        return {
          message: 'Your team is still being created. Please check back shortly.',
          status: 'pending',
        };
      }
      throw new NotFoundException('Team not found');
    }

    return {
      id: team.id,
      name: team.name,
      budget: Number(team.budget),
      totalPlayers: team.players.length,
      players: team.players.map((player) => ({
        id: player.id,
        name: `${player.firstName} ${player.lastName}`,
        country: player.country,
        age: player.age,
        position: player.position,
        marketValue: Number(player.marketValue),
      })),
    };
  }
}

