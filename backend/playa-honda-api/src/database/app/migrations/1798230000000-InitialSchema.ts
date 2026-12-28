import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1798230000000 implements MigrationInterface {
  name = 'InitialSchema1798230000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`devices\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`platform\` enum ('ANDROID', 'IOS', 'WEB') NOT NULL DEFAULT 'ANDROID', \`fcm_token\` varchar(255) NULL, \`device_name\` varchar(120) NULL, \`app_version\` varchar(30) NULL, \`last_seen_at\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_devices_user_id\` (\`user_id\`), UNIQUE INDEX \`UQ_devices_fcm_token\` (\`fcm_token\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`password_reset_tokens\` (\`id\` varchar(36) NOT NULL, \`user_id\` int NOT NULL, \`token_hash\` char(64) NOT NULL, \`expires_at\` datetime NOT NULL, \`used_at\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_password_reset_tokens_user_id\` (\`user_id\`), UNIQUE INDEX \`UQ_password_reset_tokens_token_hash\` (\`token_hash\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`property_links\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`original_owner_id\` int NOT NULL, \`original_property_code\` varchar(50) NOT NULL, \`verification_method\` enum ('DOCUMENT_AND_PROPERTY', 'ADMIN_REVIEW') NOT NULL DEFAULT 'DOCUMENT_AND_PROPERTY', \`status\` enum ('PENDING', 'VERIFIED', 'REJECTED', 'REVOKED') NOT NULL DEFAULT 'PENDING', \`reviewed_by_user_id\` int NULL, \`reviewed_at\` datetime NULL, \`rejection_reason\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_property_links_reviewed_by\` (\`reviewed_by_user_id\`), INDEX \`IDX_property_links_original_property\` (\`original_owner_id\`, \`original_property_code\`), UNIQUE INDEX \`UQ_property_links_user_property\` (\`user_id\`, \`original_owner_id\`, \`original_property_code\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`permissions\` (\`id\` int NOT NULL AUTO_INCREMENT, \`code\` varchar(80) NOT NULL, \`module\` varchar(50) NOT NULL, \`action\` varchar(50) NOT NULL, \`description\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`UQ_permissions_code\` (\`code\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`role_permissions\` (\`role_id\` int NOT NULL, \`permission_id\` int NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_role_permissions_permission_id\` (\`permission_id\`), PRIMARY KEY (\`role_id\`, \`permission_id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`roles\` (\`id\` int NOT NULL AUTO_INCREMENT, \`code\` varchar(30) NOT NULL, \`name\` varchar(80) NOT NULL, \`description\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`UQ_roles_code\` (\`code\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`sessions\` (\`id\` varchar(36) NOT NULL, \`user_id\` int NOT NULL, \`refresh_token_hash\` char(64) NOT NULL, \`expires_at\` datetime NOT NULL, \`revoked_at\` datetime NULL, \`last_used_at\` datetime NULL, \`ip_address\` varchar(45) NULL, \`user_agent\` varchar(500) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_sessions_expires_at\` (\`expires_at\`), INDEX \`IDX_sessions_user_id\` (\`user_id\`), UNIQUE INDEX \`UQ_sessions_refresh_token_hash\` (\`refresh_token_hash\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`users\` (\`id\` int NOT NULL AUTO_INCREMENT, \`role_id\` int NOT NULL, \`first_name\` varchar(100) NOT NULL, \`last_name\` varchar(100) NOT NULL, \`dni\` varchar(20) NULL, \`email\` varchar(150) NOT NULL, \`phone\` varchar(30) NULL, \`password_hash\` varchar(255) NOT NULL, \`status\` enum ('PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED') NOT NULL DEFAULT 'PENDING', \`last_login_at\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_users_status\` (\`status\`), INDEX \`IDX_users_role_id\` (\`role_id\`), UNIQUE INDEX \`UQ_users_dni\` (\`dni\`), UNIQUE INDEX \`UQ_users_email\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`audit_logs\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NULL, \`action\` varchar(100) NOT NULL, \`module\` varchar(50) NOT NULL, \`entity_type\` varchar(50) NULL, \`entity_id\` int NULL, \`description\` varchar(500) NULL, \`metadata\` json NULL, \`ip_address\` varchar(45) NULL, \`user_agent\` varchar(500) NULL, \`request_id\` varchar(100) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_audit_logs_entity\` (\`entity_type\`, \`entity_id\`), INDEX \`IDX_audit_logs_module_created_at\` (\`module\`, \`created_at\`), INDEX \`IDX_audit_logs_user_id\` (\`user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`complaints\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`property_link_id\` int NULL, \`category\` varchar(80) NOT NULL, \`subject\` varchar(200) NOT NULL, \`description\` text NOT NULL, \`status\` enum ('REGISTERED', 'UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'REGISTERED', \`assigned_to_user_id\` int NULL, \`admin_response\` text NULL, \`responded_by_user_id\` int NULL, \`responded_at\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_complaints_responded_by_user_id\` (\`responded_by_user_id\`), INDEX \`IDX_complaints_assigned_to_user_id\` (\`assigned_to_user_id\`), INDEX \`IDX_complaints_status\` (\`status\`), INDEX \`IDX_complaints_property_link_id\` (\`property_link_id\`), INDEX \`IDX_complaints_user_id\` (\`user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`complaint_updates\` (\`id\` int NOT NULL AUTO_INCREMENT, \`complaint_id\` int NOT NULL, \`author_user_id\` int NULL, \`status\` enum ('REGISTERED', 'UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NULL, \`message\` text NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_complaint_updates_author_user_id\` (\`author_user_id\`), INDEX \`IDX_complaint_updates_complaint_id\` (\`complaint_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`incidents\` (\`id\` int NOT NULL AUTO_INCREMENT, \`reported_by_user_id\` int NOT NULL, \`property_link_id\` int NULL, \`type\` varchar(80) NOT NULL, \`title\` varchar(200) NOT NULL, \`description\` text NOT NULL, \`location\` varchar(255) NULL, \`occurred_at\` datetime NOT NULL, \`priority\` enum ('LOW', 'MEDIUM', 'HIGH', 'URGENT') NOT NULL DEFAULT 'MEDIUM', \`status\` enum ('REGISTERED', 'PENDING', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'REGISTERED', \`assigned_to_user_id\` int NULL, \`resolved_at\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_incidents_assigned_to_user_id\` (\`assigned_to_user_id\`), INDEX \`IDX_incidents_priority\` (\`priority\`), INDEX \`IDX_incidents_status\` (\`status\`), INDEX \`IDX_incidents_property_link_id\` (\`property_link_id\`), INDEX \`IDX_incidents_reported_by_user_id\` (\`reported_by_user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`incident_updates\` (\`id\` int NOT NULL AUTO_INCREMENT, \`incident_id\` int NOT NULL, \`author_user_id\` int NULL, \`status\` enum ('REGISTERED', 'PENDING', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NULL, \`message\` text NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_incident_updates_author_user_id\` (\`author_user_id\`), INDEX \`IDX_incident_updates_incident_id\` (\`incident_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`news\` (\`id\` int NOT NULL AUTO_INCREMENT, \`title\` varchar(200) NOT NULL, \`summary\` varchar(500) NOT NULL, \`content\` text NOT NULL, \`image_url\` varchar(500) NULL, \`category\` enum ('COMUNICADOS', 'SEGURIDAD', 'MANTENIMIENTO', 'EVENTOS', 'ADMINISTRACION', 'INFORMACION_GENERAL') NOT NULL, \`author_user_id\` int NULL, \`status\` enum ('DRAFT', 'PUBLISHED', 'INACTIVE') NOT NULL DEFAULT 'DRAFT', \`is_featured\` tinyint NOT NULL DEFAULT 0, \`published_at\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_news_featured\` (\`is_featured\`, \`status\`), INDEX \`IDX_news_author_user_id\` (\`author_user_id\`), INDEX \`IDX_news_category_status\` (\`category\`, \`status\`), INDEX \`IDX_news_status_published_at\` (\`status\`, \`published_at\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`notifications\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`title\` varchar(200) NOT NULL, \`body\` text NOT NULL, \`type\` varchar(60) NOT NULL DEFAULT 'GENERAL', \`data\` json NULL, \`is_read\` tinyint NOT NULL DEFAULT 0, \`read_at\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_notifications_user_read_created\` (\`user_id\`, \`is_read\`, \`created_at\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`notification_deliveries\` (\`id\` int NOT NULL AUTO_INCREMENT, \`notification_id\` int NOT NULL, \`device_id\` int NULL, \`status\` enum ('PENDING', 'SENT', 'FAILED', 'SKIPPED') NOT NULL DEFAULT 'PENDING', \`error_message\` varchar(500) NULL, \`sent_at\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_notification_deliveries_status\` (\`status\`), INDEX \`IDX_notification_deliveries_device_id\` (\`device_id\`), INDEX \`IDX_notification_deliveries_notification_id\` (\`notification_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`observations\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`property_link_id\` int NULL, \`category\` varchar(80) NOT NULL, \`description\` text NOT NULL, \`location\` varchar(255) NULL, \`status\` enum ('REGISTERED', 'UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'REGISTERED', \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_observations_status\` (\`status\`), INDEX \`IDX_observations_property_link_id\` (\`property_link_id\`), INDEX \`IDX_observations_user_id\` (\`user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`observation_updates\` (\`id\` int NOT NULL AUTO_INCREMENT, \`observation_id\` int NOT NULL, \`author_user_id\` int NULL, \`status\` enum ('REGISTERED', 'UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NULL, \`message\` text NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_observation_updates_author_user_id\` (\`author_user_id\`), INDEX \`IDX_observation_updates_observation_id\` (\`observation_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`suggestions\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`property_link_id\` int NULL, \`category\` varchar(80) NOT NULL, \`subject\` varchar(200) NOT NULL, \`description\` text NOT NULL, \`status\` enum ('REGISTERED', 'UNDER_REVIEW', 'RESPONDED', 'CLOSED') NOT NULL DEFAULT 'REGISTERED', \`admin_response\` text NULL, \`responded_by_user_id\` int NULL, \`responded_at\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_suggestions_responded_by_user_id\` (\`responded_by_user_id\`), INDEX \`IDX_suggestions_status\` (\`status\`), INDEX \`IDX_suggestions_property_link_id\` (\`property_link_id\`), INDEX \`IDX_suggestions_user_id\` (\`user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`uploads\` (\`id\` int NOT NULL AUTO_INCREMENT, \`uploader_user_id\` int NULL, \`original_name\` varchar(255) NOT NULL, \`stored_name\` varchar(255) NOT NULL, \`mime_type\` varchar(100) NOT NULL, \`size_bytes\` int NOT NULL, \`storage_driver\` enum ('LOCAL', 'S3') NOT NULL DEFAULT 'LOCAL', \`storage_path\` varchar(500) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_uploads_uploader_user_id\` (\`uploader_user_id\`), UNIQUE INDEX \`UQ_uploads_stored_name\` (\`stored_name\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`upload_attachments\` (\`id\` int NOT NULL AUTO_INCREMENT, \`file_id\` int NOT NULL, \`entity_type\` enum ('COMPLAINT', 'OBSERVATION', 'SUGGESTION', 'INCIDENT') NOT NULL, \`entity_id\` int NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_upload_attachments_entity\` (\`entity_type\`, \`entity_id\`), UNIQUE INDEX \`UQ_upload_attachments_file_entity\` (\`file_id\`, \`entity_type\`, \`entity_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`visitors\` (\`id\` int NOT NULL AUTO_INCREMENT, \`property_link_id\` int NULL, \`registered_by_user_id\` int NOT NULL, \`validated_by_user_id\` int NULL, \`full_name\` varchar(150) NOT NULL, \`document_type\` varchar(20) NULL, \`document_number\` varchar(30) NULL, \`visit_date\` date NOT NULL, \`estimated_entry_at\` datetime NULL, \`estimated_exit_at\` datetime NULL, \`guests_count\` int NOT NULL DEFAULT '1', \`observations\` text NULL, \`authorization_code\` varchar(80) NOT NULL, \`status\` enum ('PENDING', 'AUTHORIZED', 'REJECTED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED') NOT NULL DEFAULT 'PENDING', \`checked_in_at\` datetime NULL, \`checked_out_at\` datetime NULL, \`cancelled_at\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_visitors_validated_by\` (\`validated_by_user_id\`), INDEX \`IDX_visitors_property_link_date\` (\`property_link_id\`, \`visit_date\`), INDEX \`IDX_visitors_registered_by_status\` (\`registered_by_user_id\`, \`status\`), UNIQUE INDEX \`UQ_visitors_authorization_code\` (\`authorization_code\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`devices\` ADD CONSTRAINT \`FK_5e9bee993b4ce35c3606cda194c\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`password_reset_tokens\` ADD CONSTRAINT \`FK_52ac39dd8a28730c63aeb428c9c\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`property_links\` ADD CONSTRAINT \`FK_4f799909da6893996d81df140ed\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`property_links\` ADD CONSTRAINT \`FK_724ec2748418ed0eb8e41c77467\` FOREIGN KEY (\`reviewed_by_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`role_permissions\` ADD CONSTRAINT \`FK_178199805b901ccd220ab7740ec\` FOREIGN KEY (\`role_id\`) REFERENCES \`roles\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`role_permissions\` ADD CONSTRAINT \`FK_17022daf3f885f7d35423e9971e\` FOREIGN KEY (\`permission_id\`) REFERENCES \`permissions\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`sessions\` ADD CONSTRAINT \`FK_085d540d9f418cfbdc7bd55bb19\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD CONSTRAINT \`FK_a2cecd1a3531c0b041e29ba46e1\` FOREIGN KEY (\`role_id\`) REFERENCES \`roles\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_logs\` ADD CONSTRAINT \`FK_bd2726fd31b35443f2245b93ba0\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`complaints\` ADD CONSTRAINT \`FK_250ea1d40f7a564243d77705e09\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`complaints\` ADD CONSTRAINT \`FK_f915db2af837c9f46019c4221bf\` FOREIGN KEY (\`property_link_id\`) REFERENCES \`property_links\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`complaints\` ADD CONSTRAINT \`FK_c9e177d27ad0f279e44aa79f6be\` FOREIGN KEY (\`assigned_to_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`complaints\` ADD CONSTRAINT \`FK_61ed3c9e3072deb31c48aa33c1c\` FOREIGN KEY (\`responded_by_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`complaint_updates\` ADD CONSTRAINT \`FK_638b969c7f3bb20b88929e22a75\` FOREIGN KEY (\`complaint_id\`) REFERENCES \`complaints\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`complaint_updates\` ADD CONSTRAINT \`FK_a3e94256f04c3ed5460b04d286d\` FOREIGN KEY (\`author_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`incidents\` ADD CONSTRAINT \`FK_07e76fb0a4eda527ef6d63a22d1\` FOREIGN KEY (\`reported_by_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`incidents\` ADD CONSTRAINT \`FK_202ee20bdf4b24955d5bfd77ea4\` FOREIGN KEY (\`property_link_id\`) REFERENCES \`property_links\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`incidents\` ADD CONSTRAINT \`FK_5100114354fdcef3d04f200ea5d\` FOREIGN KEY (\`assigned_to_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`incident_updates\` ADD CONSTRAINT \`FK_795f420f5198c93365eef6565f2\` FOREIGN KEY (\`incident_id\`) REFERENCES \`incidents\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`incident_updates\` ADD CONSTRAINT \`FK_c05b784600ee5cf27f8ed4bf8b4\` FOREIGN KEY (\`author_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`news\` ADD CONSTRAINT \`FK_387ba23acf21121b55722657249\` FOREIGN KEY (\`author_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`notifications\` ADD CONSTRAINT \`FK_9a8a82462cab47c73d25f49261f\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`notification_deliveries\` ADD CONSTRAINT \`FK_435486b970fffc3e33a7450ee97\` FOREIGN KEY (\`notification_id\`) REFERENCES \`notifications\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`notification_deliveries\` ADD CONSTRAINT \`FK_9cb231b883c3017b5e9abbad783\` FOREIGN KEY (\`device_id\`) REFERENCES \`devices\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`observations\` ADD CONSTRAINT \`FK_d0bf217b357d328890afe2e7d86\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`observations\` ADD CONSTRAINT \`FK_0168154903567cfd0fead75cbbb\` FOREIGN KEY (\`property_link_id\`) REFERENCES \`property_links\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`observation_updates\` ADD CONSTRAINT \`FK_22b62b52ce8546b328d29c8d09f\` FOREIGN KEY (\`observation_id\`) REFERENCES \`observations\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`observation_updates\` ADD CONSTRAINT \`FK_fdde457b5f5f7e31a6441b17063\` FOREIGN KEY (\`author_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`suggestions\` ADD CONSTRAINT \`FK_d5f8b29a35d481f2c4200dae9e8\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`suggestions\` ADD CONSTRAINT \`FK_3792ec6100598a9333aa4b7bb75\` FOREIGN KEY (\`property_link_id\`) REFERENCES \`property_links\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`suggestions\` ADD CONSTRAINT \`FK_cec8a1e8f5fd711048f95417f58\` FOREIGN KEY (\`responded_by_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`uploads\` ADD CONSTRAINT \`FK_da2b532f1991ca5c4d4bd63ca7e\` FOREIGN KEY (\`uploader_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`upload_attachments\` ADD CONSTRAINT \`FK_0498fa0f46724086d90d7fc7b62\` FOREIGN KEY (\`file_id\`) REFERENCES \`uploads\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`visitors\` ADD CONSTRAINT \`FK_a57eaa1ebbb7218105bf22924b1\` FOREIGN KEY (\`property_link_id\`) REFERENCES \`property_links\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`visitors\` ADD CONSTRAINT \`FK_466a63364e19b8936ceb60b7d78\` FOREIGN KEY (\`registered_by_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`visitors\` ADD CONSTRAINT \`FK_9de2a793c5b9ce6bf33f17bfd68\` FOREIGN KEY (\`validated_by_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`visitors\` DROP FOREIGN KEY \`FK_9de2a793c5b9ce6bf33f17bfd68\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`visitors\` DROP FOREIGN KEY \`FK_466a63364e19b8936ceb60b7d78\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`visitors\` DROP FOREIGN KEY \`FK_a57eaa1ebbb7218105bf22924b1\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`upload_attachments\` DROP FOREIGN KEY \`FK_0498fa0f46724086d90d7fc7b62\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`uploads\` DROP FOREIGN KEY \`FK_da2b532f1991ca5c4d4bd63ca7e\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`suggestions\` DROP FOREIGN KEY \`FK_cec8a1e8f5fd711048f95417f58\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`suggestions\` DROP FOREIGN KEY \`FK_3792ec6100598a9333aa4b7bb75\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`suggestions\` DROP FOREIGN KEY \`FK_d5f8b29a35d481f2c4200dae9e8\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`observation_updates\` DROP FOREIGN KEY \`FK_fdde457b5f5f7e31a6441b17063\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`observation_updates\` DROP FOREIGN KEY \`FK_22b62b52ce8546b328d29c8d09f\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`observations\` DROP FOREIGN KEY \`FK_0168154903567cfd0fead75cbbb\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`observations\` DROP FOREIGN KEY \`FK_d0bf217b357d328890afe2e7d86\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`notification_deliveries\` DROP FOREIGN KEY \`FK_9cb231b883c3017b5e9abbad783\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`notification_deliveries\` DROP FOREIGN KEY \`FK_435486b970fffc3e33a7450ee97\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`notifications\` DROP FOREIGN KEY \`FK_9a8a82462cab47c73d25f49261f\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`news\` DROP FOREIGN KEY \`FK_387ba23acf21121b55722657249\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`incident_updates\` DROP FOREIGN KEY \`FK_c05b784600ee5cf27f8ed4bf8b4\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`incident_updates\` DROP FOREIGN KEY \`FK_795f420f5198c93365eef6565f2\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`incidents\` DROP FOREIGN KEY \`FK_5100114354fdcef3d04f200ea5d\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`incidents\` DROP FOREIGN KEY \`FK_202ee20bdf4b24955d5bfd77ea4\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`incidents\` DROP FOREIGN KEY \`FK_07e76fb0a4eda527ef6d63a22d1\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`complaint_updates\` DROP FOREIGN KEY \`FK_a3e94256f04c3ed5460b04d286d\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`complaint_updates\` DROP FOREIGN KEY \`FK_638b969c7f3bb20b88929e22a75\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`complaints\` DROP FOREIGN KEY \`FK_61ed3c9e3072deb31c48aa33c1c\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`complaints\` DROP FOREIGN KEY \`FK_c9e177d27ad0f279e44aa79f6be\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`complaints\` DROP FOREIGN KEY \`FK_f915db2af837c9f46019c4221bf\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`complaints\` DROP FOREIGN KEY \`FK_250ea1d40f7a564243d77705e09\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_logs\` DROP FOREIGN KEY \`FK_bd2726fd31b35443f2245b93ba0\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` DROP FOREIGN KEY \`FK_a2cecd1a3531c0b041e29ba46e1\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`sessions\` DROP FOREIGN KEY \`FK_085d540d9f418cfbdc7bd55bb19\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`role_permissions\` DROP FOREIGN KEY \`FK_17022daf3f885f7d35423e9971e\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`role_permissions\` DROP FOREIGN KEY \`FK_178199805b901ccd220ab7740ec\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`property_links\` DROP FOREIGN KEY \`FK_724ec2748418ed0eb8e41c77467\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`property_links\` DROP FOREIGN KEY \`FK_4f799909da6893996d81df140ed\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`password_reset_tokens\` DROP FOREIGN KEY \`FK_52ac39dd8a28730c63aeb428c9c\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`devices\` DROP FOREIGN KEY \`FK_5e9bee993b4ce35c3606cda194c\``,
    );
    await queryRunner.query(
      `DROP INDEX \`UQ_visitors_authorization_code\` ON \`visitors\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_visitors_registered_by_status\` ON \`visitors\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_visitors_property_link_date\` ON \`visitors\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_visitors_validated_by\` ON \`visitors\``,
    );
    await queryRunner.query(`DROP TABLE \`visitors\``);
    await queryRunner.query(
      `DROP INDEX \`UQ_upload_attachments_file_entity\` ON \`upload_attachments\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_upload_attachments_entity\` ON \`upload_attachments\``,
    );
    await queryRunner.query(`DROP TABLE \`upload_attachments\``);
    await queryRunner.query(
      `DROP INDEX \`UQ_uploads_stored_name\` ON \`uploads\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_uploads_uploader_user_id\` ON \`uploads\``,
    );
    await queryRunner.query(`DROP TABLE \`uploads\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_suggestions_user_id\` ON \`suggestions\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_suggestions_property_link_id\` ON \`suggestions\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_suggestions_status\` ON \`suggestions\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_suggestions_responded_by_user_id\` ON \`suggestions\``,
    );
    await queryRunner.query(`DROP TABLE \`suggestions\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_observation_updates_observation_id\` ON \`observation_updates\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_observation_updates_author_user_id\` ON \`observation_updates\``,
    );
    await queryRunner.query(`DROP TABLE \`observation_updates\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_observations_user_id\` ON \`observations\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_observations_property_link_id\` ON \`observations\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_observations_status\` ON \`observations\``,
    );
    await queryRunner.query(`DROP TABLE \`observations\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_notification_deliveries_notification_id\` ON \`notification_deliveries\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_notification_deliveries_device_id\` ON \`notification_deliveries\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_notification_deliveries_status\` ON \`notification_deliveries\``,
    );
    await queryRunner.query(`DROP TABLE \`notification_deliveries\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_notifications_user_read_created\` ON \`notifications\``,
    );
    await queryRunner.query(`DROP TABLE \`notifications\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_news_status_published_at\` ON \`news\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_news_category_status\` ON \`news\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_news_author_user_id\` ON \`news\``,
    );
    await queryRunner.query(`DROP INDEX \`IDX_news_featured\` ON \`news\``);
    await queryRunner.query(`DROP TABLE \`news\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_incident_updates_incident_id\` ON \`incident_updates\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_incident_updates_author_user_id\` ON \`incident_updates\``,
    );
    await queryRunner.query(`DROP TABLE \`incident_updates\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_incidents_reported_by_user_id\` ON \`incidents\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_incidents_property_link_id\` ON \`incidents\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_incidents_status\` ON \`incidents\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_incidents_priority\` ON \`incidents\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_incidents_assigned_to_user_id\` ON \`incidents\``,
    );
    await queryRunner.query(`DROP TABLE \`incidents\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_complaint_updates_complaint_id\` ON \`complaint_updates\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_complaint_updates_author_user_id\` ON \`complaint_updates\``,
    );
    await queryRunner.query(`DROP TABLE \`complaint_updates\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_complaints_user_id\` ON \`complaints\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_complaints_property_link_id\` ON \`complaints\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_complaints_status\` ON \`complaints\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_complaints_assigned_to_user_id\` ON \`complaints\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_complaints_responded_by_user_id\` ON \`complaints\``,
    );
    await queryRunner.query(`DROP TABLE \`complaints\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_audit_logs_user_id\` ON \`audit_logs\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_audit_logs_module_created_at\` ON \`audit_logs\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_audit_logs_entity\` ON \`audit_logs\``,
    );
    await queryRunner.query(`DROP TABLE \`audit_logs\``);
    await queryRunner.query(`DROP INDEX \`UQ_users_email\` ON \`users\``);
    await queryRunner.query(`DROP INDEX \`UQ_users_dni\` ON \`users\``);
    await queryRunner.query(`DROP INDEX \`IDX_users_role_id\` ON \`users\``);
    await queryRunner.query(`DROP INDEX \`IDX_users_status\` ON \`users\``);
    await queryRunner.query(`DROP TABLE \`users\``);
    await queryRunner.query(
      `DROP INDEX \`UQ_sessions_refresh_token_hash\` ON \`sessions\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_sessions_user_id\` ON \`sessions\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_sessions_expires_at\` ON \`sessions\``,
    );
    await queryRunner.query(`DROP TABLE \`sessions\``);
    await queryRunner.query(`DROP INDEX \`UQ_roles_code\` ON \`roles\``);
    await queryRunner.query(`DROP TABLE \`roles\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_role_permissions_permission_id\` ON \`role_permissions\``,
    );
    await queryRunner.query(`DROP TABLE \`role_permissions\``);
    await queryRunner.query(
      `DROP INDEX \`UQ_permissions_code\` ON \`permissions\``,
    );
    await queryRunner.query(`DROP TABLE \`permissions\``);
    await queryRunner.query(
      `DROP INDEX \`UQ_property_links_user_property\` ON \`property_links\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_property_links_original_property\` ON \`property_links\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_property_links_reviewed_by\` ON \`property_links\``,
    );
    await queryRunner.query(`DROP TABLE \`property_links\``);
    await queryRunner.query(
      `DROP INDEX \`UQ_password_reset_tokens_token_hash\` ON \`password_reset_tokens\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_password_reset_tokens_user_id\` ON \`password_reset_tokens\``,
    );
    await queryRunner.query(`DROP TABLE \`password_reset_tokens\``);
    await queryRunner.query(
      `DROP INDEX \`UQ_devices_fcm_token\` ON \`devices\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_devices_user_id\` ON \`devices\``,
    );
    await queryRunner.query(`DROP TABLE \`devices\``);
  }
}
