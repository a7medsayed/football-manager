import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToOne,
} from 'typeorm';
import { Team } from './team.entity';
import { Transfer } from './transfer.entity';

export enum PlayerPosition {
  GOALKEEPER = 'Goalkeeper',
  DEFENDER = 'Defender',
  MIDFIELDER = 'Midfielder',
  ATTACKER = 'Attacker',
}

@Entity('players')
export class Player {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column()
  country: string;

  @Column({ type: 'int' })
  age: number;

  @Column({
    type: 'text',
    enum: PlayerPosition,
  })
  position: PlayerPosition;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  marketValue: number;

  @ManyToOne(() => Team, (team) => team.players, { onDelete: 'SET NULL' })
  team: Team;

  @Column({ nullable: true })
  teamId: string;

  @OneToOne(() => Transfer, (transfer) => transfer.player)
  transfer: Transfer;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

