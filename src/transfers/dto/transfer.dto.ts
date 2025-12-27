import { IsUUID, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class AddToTransferListDto {
  @IsUUID()
  playerId: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  askingPrice: number;
}

export class RemoveFromTransferListDto {
  @IsUUID()
  playerId: string;
}

export class BuyPlayerDto {
  @IsUUID()
  transferId: string;
}

export class TransferFilterDto {
  @IsOptional()
  @IsString()
  teamName?: string;

  @IsOptional()
  @IsString()
  playerName?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  minPrice?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  maxPrice?: number;
}

