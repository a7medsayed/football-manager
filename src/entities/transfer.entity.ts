import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Player } from './player.entity';

@Entity('transfers')
export class Transfer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Player, (player) => player.transfer, { onDelete: 'CASCADE' })
  @JoinColumn()
  player: Player;

  @Column()
  playerId: string;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  askingPrice: number;

  @Column()
  sellerTeamId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

