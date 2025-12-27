import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Query,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { TransfersService } from './transfers.service';
import {
  AddToTransferListDto,
  BuyPlayerDto,
  TransferFilterDto,
} from './dto/transfer.dto';
import { User } from '../entities/user.entity';

interface RequestWithUser extends Request {
  user: User;
}

@Controller('transfers')
@UseGuards(AuthGuard('jwt'))
export class TransfersController {
  constructor(private transfersService: TransfersService) {}

  /**
   * Get transfer list with optional filters
   * Filters: teamName, playerName, minPrice, maxPrice
   */
  @Get()
  async getTransferList(@Query() filters: TransferFilterDto) {
    const transfers = await this.transfersService.getTransferList(filters);

    return transfers.map((transfer) => ({
      id: transfer.id,
      player: {
        id: transfer.player.id,
        name: `${transfer.player.firstName} ${transfer.player.lastName}`,
        country: transfer.player.country,
        age: transfer.player.age,
        position: transfer.player.position,
        marketValue: Number(transfer.player.marketValue),
      },
      askingPrice: Number(transfer.askingPrice),
      purchasePrice: Math.floor(Number(transfer.askingPrice) * 0.95),
      listedAt: transfer.createdAt,
    }));
  }

  /**
   * Add a player to the transfer list
   */
  @Post('list')
  async addToTransferList(
    @Request() req: RequestWithUser,
    @Body() dto: AddToTransferListDto,
  ) {
    const transfer = await this.transfersService.addToTransferList(
      req.user.id,
      dto,
    );

    return {
      message: 'Player added to transfer list',
      transfer: {
        id: transfer.id,
        playerId: transfer.playerId,
        askingPrice: Number(transfer.askingPrice),
      },
    };
  }

  /**
   * Remove a player from the transfer list
   */
  @Delete('list/:playerId')
  async removeFromTransferList(
    @Request() req: RequestWithUser,
    @Param('playerId') playerId: string,
  ) {
    await this.transfersService.removeFromTransferList(req.user.id, playerId);

    return {
      message: 'Player removed from transfer list',
    };
  }

  /**
   * Buy a player from the transfer market
   */
  @Post('buy')
  async buyPlayer(@Request() req: RequestWithUser, @Body() dto: BuyPlayerDto) {
    return this.transfersService.buyPlayer(req.user.id, dto);
  }
}

