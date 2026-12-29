import { MigrationInterface, QueryRunner } from 'typeorm';

export class Surveys1798270000000 implements MigrationInterface {
  name = 'Surveys1798270000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`surveys\` (\`id\` int NOT NULL AUTO_INCREMENT, \`title\` varchar(200) NOT NULL, \`description\` text NULL, \`questions\` json NOT NULL, \`status\` enum ('DRAFT','PUBLISHED','CLOSED') NOT NULL DEFAULT 'DRAFT', \`closes_at\` datetime NULL, \`created_by_user_id\` int NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`survey_responses\` (\`id\` int NOT NULL AUTO_INCREMENT, \`survey_id\` int NOT NULL, \`user_id\` int NOT NULL, \`answers\` json NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE INDEX \`UQ_survey_response_survey_user\` (\`survey_id\`,\`user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`surveys\` ADD CONSTRAINT \`FK_surveys_created_by\` FOREIGN KEY (\`created_by_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`survey_responses\` ADD CONSTRAINT \`FK_survey_responses_survey\` FOREIGN KEY (\`survey_id\`) REFERENCES \`surveys\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`survey_responses\` ADD CONSTRAINT \`FK_survey_responses_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`survey_responses\` DROP FOREIGN KEY \`FK_survey_responses_user\``);
    await queryRunner.query(`ALTER TABLE \`survey_responses\` DROP FOREIGN KEY \`FK_survey_responses_survey\``);
    await queryRunner.query(`ALTER TABLE \`surveys\` DROP FOREIGN KEY \`FK_surveys_created_by\``);
    await queryRunner.query(`DROP TABLE \`survey_responses\``);
    await queryRunner.query(`DROP TABLE \`surveys\``);
  }
}
