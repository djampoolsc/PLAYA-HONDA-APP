import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';

import { NewsCategory, NewsStatus } from './enums.js';
import { User } from './user.entity.js';

@Entity('news')
@Index('IDX_news_status_published_at', ['status', 'publishedAt'])
@Index('IDX_news_category_status', ['category', 'status'])
@Index('IDX_news_author_user_id', ['authorUserId'])
@Index('IDX_news_featured', ['isFeatured', 'status'])
export class News {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'title', type: 'varchar', length: 200 })
  title!: string;

  @Column({ name: 'summary', type: 'varchar', length: 500 })
  summary!: string;

  @Column({ name: 'content', type: 'text' })
  content!: string;

  @Column({ name: 'image_url', type: 'varchar', length: 500, nullable: true })
  imageUrl!: string | null;

  @Column({ name: 'category', type: 'enum', enum: NewsCategory })
  category!: NewsCategory;

  @Column({ name: 'author_user_id', type: 'int', nullable: true })
  authorUserId!: number | null;

  @Column({ name: 'status', type: 'enum', enum: NewsStatus, default: NewsStatus.DRAFT })
  status!: NewsStatus;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured!: boolean;

  @Column({ name: 'published_at', type: 'datetime', nullable: true })
  publishedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'author_user_id' })
  author!: Relation<User> | null;
}
