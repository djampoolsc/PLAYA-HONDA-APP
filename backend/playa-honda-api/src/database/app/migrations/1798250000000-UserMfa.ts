import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserMfa1798250000000 implements MigrationInterface {
  name = 'UserMfa1798250000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD \`mfa_enabled\` tinyint NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD \`mfa_secret_encrypted\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD \`mfa_recovery_codes_hash\` json NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`mfa_recovery_codes_hash\``);
    await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`mfa_secret_encrypted\``);
    await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`mfa_enabled\``);
  }
}
