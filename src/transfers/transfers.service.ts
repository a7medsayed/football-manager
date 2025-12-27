import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Transfer } from '../entities/transfer.entity';
import { Player } from '../entities/player.entity';
import { Team } from '../entities/team.entity';
import { TeamsService } from '../teams/teams.service';
import {
  AddToTransferListDto,
  BuyPlayerDto,
  TransferFilterDto,
} from './dto/transfer.dto';

@Injectable()
export class TransfersService {
  constructor(
    @InjectRepository(Transfer)
    private transferRepository: Repository<Transfer>,
    @InjectRepository(Player)
    private playerRepository: Repository<Player>,
    @InjectRepository(Team)
    private teamRepository: Repository<Team>,
    private teamsService: TeamsService,
  ) {}

  async getTransferList(filters: TransferFilterDto): Promise<Transfer[]> {
    const queryBuilder: SelectQueryBuilder<Transfer> = this.transferRepository
      .createQueryBuilder('transfer')
      .leftJoinAndSelect('transfer.player', 'player')
      .leftJoin('player.team', 'team')
      .addSelect(['team.id', 'team.name']);

    // Filter by team name
    if (filters.teamName) {
      queryBuilder.andWhere('LOWER(team.name) LIKE LOWER(:teamName)', {
        teamName: `%${filters.teamName}%`,
      });
    }

    // Filter by player name
    if (filters.playerName) {
      queryBuilder.andWhere(
        '(LOWER(player.firstName) LIKE LOWER(:playerName) OR LOWER(player.lastName) LIKE LOWER(:playerName))',
        { playerName: `%${filters.playerName}%` },
      );
    }

    // Filter by min price
    if (filters.minPrice !== undefined) {
      queryBuilder.andWhere('transfer.askingPrice >= :minPrice', {
        minPrice: filters.minPrice,
      });
    }

    // Filter by max price
    if (filters.maxPrice !== undefined) {
      queryBuilder.andWhere('transfer.askingPrice <= :maxPrice', {
        maxPrice: filters.maxPrice,
      });
    }

    return queryBuilder.getMany();
  }

  async addToTransferList(
    userId: string,
    dto: AddToTransferListDto,
  ): Promise<Transfer> {
    // Get player and verify ownership
    const player = await this.playerRepository.findOne({
      where: { id: dto.playerId },
      relations: ['team', 'transfer'],
    });

    if (!player) {
      throw new NotFoundException('Player not found');
    }

    if (!player.team) {
      throw new BadRequestException('Player does not belong to any team');
    }

    // Verify the player belongs to the user's team
    const userTeam = await this.teamsService.getTeamByUserId(userId);
    if (!userTeam || player.teamId !== userTeam.id) {
      throw new ForbiddenException('You can only list your own players');
    }

    // Check if already on transfer list
    if (player.transfer) {
      throw new BadRequestException('Player is already on the transfer list');
    }

    // Check if team will have at least 15 players after potential sale
    const canSell = await this.teamsService.validatePlayerCount(
      player.teamId,
      -1,
    );
    if (!canSell) {
      throw new BadRequestException(
        'Cannot list player. Team must have at least 15 players.',
      );
    }

    // Create transfer listing
    const transfer = this.transferRepository.create({
      playerId: player.id,
      askingPrice: dto.askingPrice,
      sellerTeamId: player.teamId,
    });

    await this.transferRepository.save(transfer);

    return this.transferRepository.findOne({
      where: { id: transfer.id },
      relations: ['player'],
    }) as Promise<Transfer>;
  }

  async removeFromTransferList(
    userId: string,
    playerId: string,
  ): Promise<void> {
    // Get player and verify ownership
    const player = await this.playerRepository.findOne({
      where: { id: playerId },
      relations: ['team', 'transfer'],
    });

    if (!player) {
      throw new NotFoundException('Player not found');
    }

    // Verify the player belongs to the user's team
    const userTeam = await this.teamsService.getTeamByUserId(userId);
    if (!userTeam || player.teamId !== userTeam.id) {
      throw new ForbiddenException('You can only remove your own players from the list');
    }

    if (!player.transfer) {
      throw new BadRequestException('Player is not on the transfer list');
    }

    await this.transferRepository.remove(player.transfer);
  }

  async buyPlayer(userId: string, dto: BuyPlayerDto): Promise<{ message: string; player: Player }> {
    // Get the transfer listing
    const transfer = await this.transferRepository.findOne({
      where: { id: dto.transferId },
      relations: ['player'],
    });

    if (!transfer) {
      throw new NotFoundException('Transfer listing not found');
    }

    // Get buyer's team
    const buyerTeam = await this.teamsService.getTeamByUserId(userId);
    if (!buyerTeam) {
      throw new BadRequestException('You do not have a team');
    }

    // Cannot buy your own player
    if (transfer.sellerTeamId === buyerTeam.id) {
      throw new BadRequestException('You cannot buy your own player');
    }

    // Check if buyer team can have more players (max 25)
    const canBuy = await this.teamsService.validatePlayerCount(buyerTeam.id, 1);
    if (!canBuy) {
      throw new BadRequestException(
        'Cannot buy player. Your team cannot have more than 25 players.',
      );
    }

    // Calculate actual price (95% of asking price)
    const actualPrice = Math.floor(Number(transfer.askingPrice) * 0.95);

    // Check if buyer has enough budget
    if (Number(buyerTeam.budget) < actualPrice) {
      throw new BadRequestException(
        `Insufficient budget. You need $${actualPrice.toLocaleString()} but have $${Number(buyerTeam.budget).toLocaleString()}`,
      );
    }

    // Perform the transfer
    // 1. Deduct from buyer's budget
    await this.teamsService.updateBudget(buyerTeam.id, -actualPrice);

    // 2. Add to seller's budget
    await this.teamsService.updateBudget(transfer.sellerTeamId, actualPrice);

    // 3. Transfer player to new team
    const player = transfer.player;
    player.teamId = buyerTeam.id;
    player.marketValue = actualPrice; // Update market value to purchase price
    await this.playerRepository.save(player);

    // 4. Remove from transfer list
    await this.transferRepository.remove(transfer);

    return {
      message: `Successfully purchased ${player.firstName} ${player.lastName} for $${actualPrice.toLocaleString()}`,
      player: player,
    };
  }
}

