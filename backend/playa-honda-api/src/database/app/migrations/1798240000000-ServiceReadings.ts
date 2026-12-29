import { MigrationInterface, QueryRunner } from 'typeorm';

export class ServiceReadings1798240000000 implements MigrationInterface {
  name = 'ServiceReadings1798240000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`service_readings\` (\`id\` int NOT NULL AUTO_INCREMENT, \`property_code\` varchar(50) NOT NULL, \`reading_date\` date NOT NULL, \`electricity_reading\` decimal(12,2) NULL, \`water_reading\` decimal(12,2) NULL, \`electricity_consumption\` decimal(12,2) NULL, \`water_consumption\` decimal(12,2) NULL, \`notes\` text NULL, \`recorded_by_user_id\` int NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_service_readings_recorded_by\` (\`recorded_by_user_id\`), UNIQUE INDEX \`UQ_service_readings_property_date\` (\`property_code\`, \`reading_date\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`service_readings\` ADD CONSTRAINT \`FK_service_readings_recorded_by\` FOREIGN KEY (\`recorded_by_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`service_readings\` DROP FOREIGN KEY \`FK_service_readings_recorded_by\``,
    );
    await queryRunner.query(`DROP INDEX \`UQ_service_readings_property_date\` ON \`service_readings\``);
    await queryRunner.query(`DROP INDEX \`IDX_service_readings_recorded_by\` ON \`service_readings\``);
    await queryRunner.query(`DROP TABLE \`service_readings\``);
  }
}
