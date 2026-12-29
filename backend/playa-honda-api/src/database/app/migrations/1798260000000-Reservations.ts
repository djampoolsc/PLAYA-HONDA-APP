import { MigrationInterface, QueryRunner } from 'typeorm';

export class Reservations1798260000000 implements MigrationInterface {
  name = 'Reservations1798260000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`reservations\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`property_link_id\` int NULL, \`area_code\` enum ('PISCINA','PARRILLAS','TENIS','FRONTON','SALON') NOT NULL, \`start_at\` datetime NOT NULL, \`end_at\` datetime NOT NULL, \`guests_count\` int NOT NULL DEFAULT '1', \`notes\` text NULL, \`status\` enum ('PENDING','AUTHORIZED','REJECTED','CANCELLED','COMPLETED') NOT NULL DEFAULT 'PENDING', \`cancelled_at\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_reservations_area_period\` (\`area_code\`,\`start_at\`,\`end_at\`), INDEX \`IDX_reservations_user_status\` (\`user_id\`,\`status\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`reservations\` ADD CONSTRAINT \`FK_reservations_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`reservations\` ADD CONSTRAINT \`FK_reservations_property_link\` FOREIGN KEY (\`property_link_id\`) REFERENCES \`property_links\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`reservations\` DROP FOREIGN KEY \`FK_reservations_property_link\``);
    await queryRunner.query(`ALTER TABLE \`reservations\` DROP FOREIGN KEY \`FK_reservations_user\``);
    await queryRunner.query(`DROP TABLE \`reservations\``);
  }
}
