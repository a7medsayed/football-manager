import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team } from '../entities/team.entity';
import { User } from '../entities/user.entity';
import { Player, PlayerPosition } from '../entities/player.entity';

// Player name data for random generation
const FIRST_NAMES = [
  'James', 'John', 'David', 'Michael', 'Carlos', 'Pedro', 'Luis', 'Marco',
  'Antonio', 'Paolo', 'Luca', 'Hans', 'Pierre', 'Jean', 'Mohammed', 'Ali',
  'Alex', 'Max', 'Thomas', 'Chris', 'Eric', 'Ryan', 'Kevin', 'Daniel',
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Garcia', 'Rodriguez', 'Martinez', 'Silva', 'Santos',
  'Rossi', 'Mueller', 'Schmidt', 'Bernard', 'Dubois', 'Ahmed', 'Hassan',
  'Wilson', 'Taylor', 'Brown', 'Davis', 'Miller', 'Anderson', 'Thomas',
];

const COUNTRIES = [
  'Brazil', 'Argentina', 'Germany', 'Spain', 'France', 'Italy', 'England',
  'Portugal', 'Netherlands', 'Belgium', 'Croatia', 'Uruguay', 'Colombia',
  'Mexico', 'USA', 'Japan', 'South Korea', 'Nigeria', 'Egypt', 'Morocco',
];

const TEAM_NAMES = [
  'FC United', 'Athletic Club', 'Sporting FC', 'Rangers FC', 'City FC',
  'United FC', 'Dynamo FC', 'Olympique FC', 'Real FC', 'Inter FC',
];

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team)
    private teamRepository: Repository<Team>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Player)
    private playerRepository: Repository<Player>,
  ) {}

  /**
   * Creates a team for a new user with 20 players
   * This is designed to run in the background
   */
  async createTeamForUser(userId: string): Promise<Team> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Simulate processing time
    await this.delay(2000);

    // Generate a unique team name
    const baseName = TEAM_NAMES[Math.floor(Math.random() * TEAM_NAMES.length)];
    const teamName = `${baseName} ${Date.now().toString().slice(-4)}`;

    // Create team with $5,000,000 budget
    const team = this.teamRepository.create({
      name: teamName,
      budget: 5000000,
      userId: userId,
    });

    await this.teamRepository.save(team);

    // Create 20 players with specified positions
    const positions = [
      ...Array(3).fill(PlayerPosition.GOALKEEPER),
      ...Array(6).fill(PlayerPosition.DEFENDER),
      ...Array(6).fill(PlayerPosition.MIDFIELDER),
      ...Array(5).fill(PlayerPosition.ATTACKER),
    ];

    const players: Player[] = [];
    for (const position of positions) {
      const player = this.playerRepository.create({
        firstName: FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)],
        lastName: LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)],
        country: COUNTRIES[Math.floor(Math.random() * COUNTRIES.length)],
        age: Math.floor(Math.random() * 18) + 18, // 18-35 years
        position: position,
        marketValue: this.generateMarketValue(position),
        teamId: team.id,
      });
      players.push(player);
    }

    await this.playerRepository.save(players);

    // Update user to indicate team creation is complete
    user.teamCreationInProgress = false;
    await this.userRepository.save(user);

    return team;
  }

  private generateMarketValue(position: PlayerPosition): number {
    // Generate random market value between $500,000 and $2,000,000
    const baseValue = 500000;
    const maxAdditional = 1500000;
    const value = baseValue + Math.floor(Math.random() * maxAdditional);
    // Round to nearest 10000
    return Math.round(value / 10000) * 10000;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getTeamByUserId(userId: string): Promise<Team | null> {
    return this.teamRepository.findOne({
      where: { userId },
      relations: ['players'],
    });
  }

  async getTeamWithPlayers(teamId: string): Promise<Team> {
    const team = await this.teamRepository.findOne({
      where: { id: teamId },
      relations: ['players'],
    });

    if (!team) {
      throw new NotFoundException('Team not found');
    }

    return team;
  }

  async validatePlayerCount(teamId: string, adjustment: number): Promise<boolean> {
    const team = await this.teamRepository.findOne({
      where: { id: teamId },
      relations: ['players'],
    });

    if (!team) {
      return false;
    }

    const newCount = team.players.length + adjustment;
    return newCount >= 15 && newCount <= 25;
  }

  async updateBudget(teamId: string, amount: number): Promise<void> {
    const team = await this.teamRepository.findOne({ where: { id: teamId } });
    if (!team) {
      throw new NotFoundException('Team not found');
    }

    const newBudget = Number(team.budget) + amount;
    if (newBudget < 0) {
      throw new BadRequestException('Insufficient budget');
    }

    team.budget = newBudget;
    await this.teamRepository.save(team);
  }
}

