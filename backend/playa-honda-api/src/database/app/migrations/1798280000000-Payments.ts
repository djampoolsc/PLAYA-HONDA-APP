import { MigrationInterface, QueryRunner } from 'typeorm';

export class Payments1798280000000 implements MigrationInterface {
  name = 'Payments1798280000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`payments\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`receipt_reference\` varchar(100) NOT NULL, \`amount\` decimal(12,2) NOT NULL, \`currency\` varchar(3) NOT NULL DEFAULT 'PEN', \`provider\` enum ('MANUAL','EXTERNAL') NOT NULL DEFAULT 'MANUAL', \`status\` enum ('PENDING','VERIFIED','REJECTED') NOT NULL DEFAULT 'PENDING', \`proof_upload_id\` int NULL, \`paid_at\` datetime NOT NULL, \`verified_by_user_id\` int NULL, \`verified_at\` datetime NULL, \`notes\` text NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_payments_user_status\` (\`user_id\`,\`status\`), INDEX \`IDX_payments_receipt_reference\` (\`receipt_reference\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`payments\` ADD CONSTRAINT \`FK_payments_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`payments\` ADD CONSTRAINT \`FK_payments_proof_upload\` FOREIGN KEY (\`proof_upload_id\`) REFERENCES \`uploads\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`payments\` ADD CONSTRAINT \`FK_payments_verified_by\` FOREIGN KEY (\`verified_by_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`payments\` DROP FOREIGN KEY \`FK_payments_verified_by\``);
    await queryRunner.query(`ALTER TABLE \`payments\` DROP FOREIGN KEY \`FK_payments_proof_upload\``);
    await queryRunner.query(`ALTER TABLE \`payments\` DROP FOREIGN KEY \`FK_payments_user\``);
    await queryRunner.query(`DROP TABLE \`payments\``);
  }
}
