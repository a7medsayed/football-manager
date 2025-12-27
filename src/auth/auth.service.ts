import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../entities/user.entity';
import { AuthDto } from './dto/auth.dto';
import { TeamsService } from '../teams/teams.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
    private teamsService: TeamsService,
  ) {}

  /**
   * Single flow for login/register
   * - If user exists, verify password and login
   * - If user doesn't exist, create user and trigger team creation
   */
  async authenticate(
    authDto: AuthDto,
  ): Promise<{ accessToken: string; isNewUser: boolean }> {
    const { email, password } = authDto;

    // Check if user exists
    let user = await this.userRepository.findOne({ where: { email } });

    if (user) {
      // Existing user - verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const accessToken = this.generateToken(user);
      return { accessToken, isNewUser: false };
    } else {
      // New user - create account
      const hashedPassword = await bcrypt.hash(password, 10);

      user = this.userRepository.create({
        email,
        password: hashedPassword,
        teamCreationInProgress: true,
      });

      await this.userRepository.save(user);

      // Trigger team creation in background
      this.teamsService.createTeamForUser(user.id).catch((error) => {
        console.error('Error creating team:', error);
      });

      const accessToken = this.generateToken(user);
      return { accessToken, isNewUser: true };
    }
  }

  private generateToken(user: User): string {
    const payload = { sub: user.id, email: user.email };
    return this.jwtService.sign(payload);
  }

  async getProfile(userId: string): Promise<{
    id: string;
    email: string;
    team: { id: string; name: string; budget: number } | null;
    teamCreationInProgress: boolean;
  }> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['team'],
    });

    if (!user) {
      throw new UnauthorizedException();
    }

    return {
      id: user.id,
      email: user.email,
      team: user.team
        ? {
            id: user.team.id,
            name: user.team.name,
            budget: Number(user.team.budget),
          }
        : null,
      teamCreationInProgress: user.teamCreationInProgress,
    };
  }
}

