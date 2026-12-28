-- ============================================================================
-- Playa Honda API - script de creacion de la base de datos `playa_honda_app`
-- Generado a partir de la migracion InitialSchema1798230000000 y los datos semilla.
-- Motor: MySQL 8 / MariaDB 10.11. Codificacion: utf8mb4.
--
-- Uso:
--   mysql -u root -p < database/playa_honda_app.sql
--
-- ATENCION: el script elimina y vuelve a crear las tablas de la aplicacion.
-- Los usuarios demo usan la contrasena DemoPass123! (solo desarrollo).
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `playa_honda_app` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `playa_honda_app`;

-- Limpieza previa de tablas de la aplicacion.
DROP TABLE IF EXISTS `visitors`;
DROP TABLE IF EXISTS `upload_attachments`;
DROP TABLE IF EXISTS `uploads`;
DROP TABLE IF EXISTS `suggestions`;
DROP TABLE IF EXISTS `observation_updates`;
DROP TABLE IF EXISTS `observations`;
DROP TABLE IF EXISTS `notification_deliveries`;
DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `news`;
DROP TABLE IF EXISTS `incident_updates`;
DROP TABLE IF EXISTS `incidents`;
DROP TABLE IF EXISTS `complaint_updates`;
DROP TABLE IF EXISTS `complaints`;
DROP TABLE IF EXISTS `audit_logs`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `sessions`;
DROP TABLE IF EXISTS `roles`;
DROP TABLE IF EXISTS `role_permissions`;
DROP TABLE IF EXISTS `permissions`;
DROP TABLE IF EXISTS `property_links`;
DROP TABLE IF EXISTS `password_reset_tokens`;
DROP TABLE IF EXISTS `devices`;
DROP TABLE IF EXISTS `migrations`;

-- Estructura: tablas, indices y claves foraneas.
CREATE TABLE `devices` (`id` int NOT NULL AUTO_INCREMENT, `user_id` int NOT NULL, `platform` enum ('ANDROID', 'IOS', 'WEB') NOT NULL DEFAULT 'ANDROID', `fcm_token` varchar(255) NULL, `device_name` varchar(120) NULL, `app_version` varchar(30) NULL, `last_seen_at` datetime NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_devices_user_id` (`user_id`), UNIQUE INDEX `UQ_devices_fcm_token` (`fcm_token`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `password_reset_tokens` (`id` varchar(36) NOT NULL, `user_id` int NOT NULL, `token_hash` char(64) NOT NULL, `expires_at` datetime NOT NULL, `used_at` datetime NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX `IDX_password_reset_tokens_user_id` (`user_id`), UNIQUE INDEX `UQ_password_reset_tokens_token_hash` (`token_hash`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `property_links` (`id` int NOT NULL AUTO_INCREMENT, `user_id` int NOT NULL, `original_owner_id` int NOT NULL, `original_property_code` varchar(50) NOT NULL, `verification_method` enum ('DOCUMENT_AND_PROPERTY', 'ADMIN_REVIEW') NOT NULL DEFAULT 'DOCUMENT_AND_PROPERTY', `status` enum ('PENDING', 'VERIFIED', 'REJECTED', 'REVOKED') NOT NULL DEFAULT 'PENDING', `reviewed_by_user_id` int NULL, `reviewed_at` datetime NULL, `rejection_reason` varchar(255) NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_property_links_reviewed_by` (`reviewed_by_user_id`), INDEX `IDX_property_links_original_property` (`original_owner_id`, `original_property_code`), UNIQUE INDEX `UQ_property_links_user_property` (`user_id`, `original_owner_id`, `original_property_code`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `permissions` (`id` int NOT NULL AUTO_INCREMENT, `code` varchar(80) NOT NULL, `module` varchar(50) NOT NULL, `action` varchar(50) NOT NULL, `description` varchar(255) NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX `UQ_permissions_code` (`code`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `role_permissions` (`role_id` int NOT NULL, `permission_id` int NOT NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX `IDX_role_permissions_permission_id` (`permission_id`), PRIMARY KEY (`role_id`, `permission_id`)) ENGINE=InnoDB;

CREATE TABLE `roles` (`id` int NOT NULL AUTO_INCREMENT, `code` varchar(30) NOT NULL, `name` varchar(80) NOT NULL, `description` varchar(255) NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX `UQ_roles_code` (`code`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `sessions` (`id` varchar(36) NOT NULL, `user_id` int NOT NULL, `refresh_token_hash` char(64) NOT NULL, `expires_at` datetime NOT NULL, `revoked_at` datetime NULL, `last_used_at` datetime NULL, `ip_address` varchar(45) NULL, `user_agent` varchar(500) NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_sessions_expires_at` (`expires_at`), INDEX `IDX_sessions_user_id` (`user_id`), UNIQUE INDEX `UQ_sessions_refresh_token_hash` (`refresh_token_hash`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `users` (`id` int NOT NULL AUTO_INCREMENT, `role_id` int NOT NULL, `first_name` varchar(100) NOT NULL, `last_name` varchar(100) NOT NULL, `dni` varchar(20) NULL, `email` varchar(150) NOT NULL, `phone` varchar(30) NULL, `password_hash` varchar(255) NOT NULL, `status` enum ('PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED') NOT NULL DEFAULT 'PENDING', `last_login_at` datetime NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_users_status` (`status`), INDEX `IDX_users_role_id` (`role_id`), UNIQUE INDEX `UQ_users_dni` (`dni`), UNIQUE INDEX `UQ_users_email` (`email`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `audit_logs` (`id` int NOT NULL AUTO_INCREMENT, `user_id` int NULL, `action` varchar(100) NOT NULL, `module` varchar(50) NOT NULL, `entity_type` varchar(50) NULL, `entity_id` int NULL, `description` varchar(500) NULL, `metadata` json NULL, `ip_address` varchar(45) NULL, `user_agent` varchar(500) NULL, `request_id` varchar(100) NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX `IDX_audit_logs_entity` (`entity_type`, `entity_id`), INDEX `IDX_audit_logs_module_created_at` (`module`, `created_at`), INDEX `IDX_audit_logs_user_id` (`user_id`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `complaints` (`id` int NOT NULL AUTO_INCREMENT, `user_id` int NOT NULL, `property_link_id` int NULL, `category` varchar(80) NOT NULL, `subject` varchar(200) NOT NULL, `description` text NOT NULL, `status` enum ('REGISTERED', 'UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'REGISTERED', `assigned_to_user_id` int NULL, `admin_response` text NULL, `responded_by_user_id` int NULL, `responded_at` datetime NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_complaints_responded_by_user_id` (`responded_by_user_id`), INDEX `IDX_complaints_assigned_to_user_id` (`assigned_to_user_id`), INDEX `IDX_complaints_status` (`status`), INDEX `IDX_complaints_property_link_id` (`property_link_id`), INDEX `IDX_complaints_user_id` (`user_id`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `complaint_updates` (`id` int NOT NULL AUTO_INCREMENT, `complaint_id` int NOT NULL, `author_user_id` int NULL, `status` enum ('REGISTERED', 'UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NULL, `message` text NOT NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX `IDX_complaint_updates_author_user_id` (`author_user_id`), INDEX `IDX_complaint_updates_complaint_id` (`complaint_id`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `incidents` (`id` int NOT NULL AUTO_INCREMENT, `reported_by_user_id` int NOT NULL, `property_link_id` int NULL, `type` varchar(80) NOT NULL, `title` varchar(200) NOT NULL, `description` text NOT NULL, `location` varchar(255) NULL, `occurred_at` datetime NOT NULL, `priority` enum ('LOW', 'MEDIUM', 'HIGH', 'URGENT') NOT NULL DEFAULT 'MEDIUM', `status` enum ('REGISTERED', 'PENDING', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'REGISTERED', `assigned_to_user_id` int NULL, `resolved_at` datetime NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_incidents_assigned_to_user_id` (`assigned_to_user_id`), INDEX `IDX_incidents_priority` (`priority`), INDEX `IDX_incidents_status` (`status`), INDEX `IDX_incidents_property_link_id` (`property_link_id`), INDEX `IDX_incidents_reported_by_user_id` (`reported_by_user_id`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `incident_updates` (`id` int NOT NULL AUTO_INCREMENT, `incident_id` int NOT NULL, `author_user_id` int NULL, `status` enum ('REGISTERED', 'PENDING', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NULL, `message` text NOT NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX `IDX_incident_updates_author_user_id` (`author_user_id`), INDEX `IDX_incident_updates_incident_id` (`incident_id`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `news` (`id` int NOT NULL AUTO_INCREMENT, `title` varchar(200) NOT NULL, `summary` varchar(500) NOT NULL, `content` text NOT NULL, `image_url` varchar(500) NULL, `category` enum ('COMUNICADOS', 'SEGURIDAD', 'MANTENIMIENTO', 'EVENTOS', 'ADMINISTRACION', 'INFORMACION_GENERAL') NOT NULL, `author_user_id` int NULL, `status` enum ('DRAFT', 'PUBLISHED', 'INACTIVE') NOT NULL DEFAULT 'DRAFT', `is_featured` tinyint NOT NULL DEFAULT 0, `published_at` datetime NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_news_featured` (`is_featured`, `status`), INDEX `IDX_news_author_user_id` (`author_user_id`), INDEX `IDX_news_category_status` (`category`, `status`), INDEX `IDX_news_status_published_at` (`status`, `published_at`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `notifications` (`id` int NOT NULL AUTO_INCREMENT, `user_id` int NOT NULL, `title` varchar(200) NOT NULL, `body` text NOT NULL, `type` varchar(60) NOT NULL DEFAULT 'GENERAL', `data` json NULL, `is_read` tinyint NOT NULL DEFAULT 0, `read_at` datetime NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_notifications_user_read_created` (`user_id`, `is_read`, `created_at`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `notification_deliveries` (`id` int NOT NULL AUTO_INCREMENT, `notification_id` int NOT NULL, `device_id` int NULL, `status` enum ('PENDING', 'SENT', 'FAILED', 'SKIPPED') NOT NULL DEFAULT 'PENDING', `error_message` varchar(500) NULL, `sent_at` datetime NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_notification_deliveries_status` (`status`), INDEX `IDX_notification_deliveries_device_id` (`device_id`), INDEX `IDX_notification_deliveries_notification_id` (`notification_id`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `observations` (`id` int NOT NULL AUTO_INCREMENT, `user_id` int NOT NULL, `property_link_id` int NULL, `category` varchar(80) NOT NULL, `description` text NOT NULL, `location` varchar(255) NULL, `status` enum ('REGISTERED', 'UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'REGISTERED', `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_observations_status` (`status`), INDEX `IDX_observations_property_link_id` (`property_link_id`), INDEX `IDX_observations_user_id` (`user_id`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `observation_updates` (`id` int NOT NULL AUTO_INCREMENT, `observation_id` int NOT NULL, `author_user_id` int NULL, `status` enum ('REGISTERED', 'UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NULL, `message` text NOT NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX `IDX_observation_updates_author_user_id` (`author_user_id`), INDEX `IDX_observation_updates_observation_id` (`observation_id`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `suggestions` (`id` int NOT NULL AUTO_INCREMENT, `user_id` int NOT NULL, `property_link_id` int NULL, `category` varchar(80) NOT NULL, `subject` varchar(200) NOT NULL, `description` text NOT NULL, `status` enum ('REGISTERED', 'UNDER_REVIEW', 'RESPONDED', 'CLOSED') NOT NULL DEFAULT 'REGISTERED', `admin_response` text NULL, `responded_by_user_id` int NULL, `responded_at` datetime NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_suggestions_responded_by_user_id` (`responded_by_user_id`), INDEX `IDX_suggestions_status` (`status`), INDEX `IDX_suggestions_property_link_id` (`property_link_id`), INDEX `IDX_suggestions_user_id` (`user_id`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `uploads` (`id` int NOT NULL AUTO_INCREMENT, `uploader_user_id` int NULL, `original_name` varchar(255) NOT NULL, `stored_name` varchar(255) NOT NULL, `mime_type` varchar(100) NOT NULL, `size_bytes` int NOT NULL, `storage_driver` enum ('LOCAL', 'S3') NOT NULL DEFAULT 'LOCAL', `storage_path` varchar(500) NOT NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_uploads_uploader_user_id` (`uploader_user_id`), UNIQUE INDEX `UQ_uploads_stored_name` (`stored_name`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `upload_attachments` (`id` int NOT NULL AUTO_INCREMENT, `file_id` int NOT NULL, `entity_type` enum ('COMPLAINT', 'OBSERVATION', 'SUGGESTION', 'INCIDENT') NOT NULL, `entity_id` int NOT NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX `IDX_upload_attachments_entity` (`entity_type`, `entity_id`), UNIQUE INDEX `UQ_upload_attachments_file_entity` (`file_id`, `entity_type`, `entity_id`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `visitors` (`id` int NOT NULL AUTO_INCREMENT, `property_link_id` int NULL, `registered_by_user_id` int NOT NULL, `validated_by_user_id` int NULL, `full_name` varchar(150) NOT NULL, `document_type` varchar(20) NULL, `document_number` varchar(30) NULL, `visit_date` date NOT NULL, `estimated_entry_at` datetime NULL, `estimated_exit_at` datetime NULL, `guests_count` int NOT NULL DEFAULT '1', `observations` text NULL, `authorization_code` varchar(80) NOT NULL, `status` enum ('PENDING', 'AUTHORIZED', 'REJECTED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED') NOT NULL DEFAULT 'PENDING', `checked_in_at` datetime NULL, `checked_out_at` datetime NULL, `cancelled_at` datetime NULL, `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX `IDX_visitors_validated_by` (`validated_by_user_id`), INDEX `IDX_visitors_property_link_date` (`property_link_id`, `visit_date`), INDEX `IDX_visitors_registered_by_status` (`registered_by_user_id`, `status`), UNIQUE INDEX `UQ_visitors_authorization_code` (`authorization_code`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

ALTER TABLE `devices` ADD CONSTRAINT `FK_5e9bee993b4ce35c3606cda194c` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `password_reset_tokens` ADD CONSTRAINT `FK_52ac39dd8a28730c63aeb428c9c` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `property_links` ADD CONSTRAINT `FK_4f799909da6893996d81df140ed` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `property_links` ADD CONSTRAINT `FK_724ec2748418ed0eb8e41c77467` FOREIGN KEY (`reviewed_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `role_permissions` ADD CONSTRAINT `FK_178199805b901ccd220ab7740ec` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `role_permissions` ADD CONSTRAINT `FK_17022daf3f885f7d35423e9971e` FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `sessions` ADD CONSTRAINT `FK_085d540d9f418cfbdc7bd55bb19` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `users` ADD CONSTRAINT `FK_a2cecd1a3531c0b041e29ba46e1` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE `audit_logs` ADD CONSTRAINT `FK_bd2726fd31b35443f2245b93ba0` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `complaints` ADD CONSTRAINT `FK_250ea1d40f7a564243d77705e09` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE `complaints` ADD CONSTRAINT `FK_f915db2af837c9f46019c4221bf` FOREIGN KEY (`property_link_id`) REFERENCES `property_links`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `complaints` ADD CONSTRAINT `FK_c9e177d27ad0f279e44aa79f6be` FOREIGN KEY (`assigned_to_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `complaints` ADD CONSTRAINT `FK_61ed3c9e3072deb31c48aa33c1c` FOREIGN KEY (`responded_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `complaint_updates` ADD CONSTRAINT `FK_638b969c7f3bb20b88929e22a75` FOREIGN KEY (`complaint_id`) REFERENCES `complaints`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `complaint_updates` ADD CONSTRAINT `FK_a3e94256f04c3ed5460b04d286d` FOREIGN KEY (`author_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `incidents` ADD CONSTRAINT `FK_07e76fb0a4eda527ef6d63a22d1` FOREIGN KEY (`reported_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE `incidents` ADD CONSTRAINT `FK_202ee20bdf4b24955d5bfd77ea4` FOREIGN KEY (`property_link_id`) REFERENCES `property_links`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `incidents` ADD CONSTRAINT `FK_5100114354fdcef3d04f200ea5d` FOREIGN KEY (`assigned_to_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `incident_updates` ADD CONSTRAINT `FK_795f420f5198c93365eef6565f2` FOREIGN KEY (`incident_id`) REFERENCES `incidents`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `incident_updates` ADD CONSTRAINT `FK_c05b784600ee5cf27f8ed4bf8b4` FOREIGN KEY (`author_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `news` ADD CONSTRAINT `FK_387ba23acf21121b55722657249` FOREIGN KEY (`author_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `notifications` ADD CONSTRAINT `FK_9a8a82462cab47c73d25f49261f` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `notification_deliveries` ADD CONSTRAINT `FK_435486b970fffc3e33a7450ee97` FOREIGN KEY (`notification_id`) REFERENCES `notifications`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `notification_deliveries` ADD CONSTRAINT `FK_9cb231b883c3017b5e9abbad783` FOREIGN KEY (`device_id`) REFERENCES `devices`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `observations` ADD CONSTRAINT `FK_d0bf217b357d328890afe2e7d86` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE `observations` ADD CONSTRAINT `FK_0168154903567cfd0fead75cbbb` FOREIGN KEY (`property_link_id`) REFERENCES `property_links`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `observation_updates` ADD CONSTRAINT `FK_22b62b52ce8546b328d29c8d09f` FOREIGN KEY (`observation_id`) REFERENCES `observations`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `observation_updates` ADD CONSTRAINT `FK_fdde457b5f5f7e31a6441b17063` FOREIGN KEY (`author_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `suggestions` ADD CONSTRAINT `FK_d5f8b29a35d481f2c4200dae9e8` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE `suggestions` ADD CONSTRAINT `FK_3792ec6100598a9333aa4b7bb75` FOREIGN KEY (`property_link_id`) REFERENCES `property_links`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `suggestions` ADD CONSTRAINT `FK_cec8a1e8f5fd711048f95417f58` FOREIGN KEY (`responded_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `uploads` ADD CONSTRAINT `FK_da2b532f1991ca5c4d4bd63ca7e` FOREIGN KEY (`uploader_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `upload_attachments` ADD CONSTRAINT `FK_0498fa0f46724086d90d7fc7b62` FOREIGN KEY (`file_id`) REFERENCES `uploads`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `visitors` ADD CONSTRAINT `FK_a57eaa1ebbb7218105bf22924b1` FOREIGN KEY (`property_link_id`) REFERENCES `property_links`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE `visitors` ADD CONSTRAINT `FK_466a63364e19b8936ceb60b7d78` FOREIGN KEY (`registered_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE `visitors` ADD CONSTRAINT `FK_9de2a793c5b9ce6bf33f17bfd68` FOREIGN KEY (`validated_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- Tabla de control de migraciones de TypeORM (la crea automaticamente la libreria).
CREATE TABLE `migrations` (`id` int NOT NULL AUTO_INCREMENT, `timestamp` bigint NOT NULL, `name` varchar(255) NOT NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB;

-- Datos semilla (roles, permisos, asignaciones, usuarios demo, noticia y notificacion).
INSERT INTO `roles` (`id`, `code`, `name`, `description`, `created_at`, `updated_at`) VALUES
(1, 'SUPERADMIN', 'Superadministrador', 'Control total del sistema y de los roles.', '2026-12-25 13:56:18.820', '2026-12-25 13:56:18.820'),
(2, 'ADMIN', 'Administrador', 'Gestión administrativa de la comunidad.', '2026-12-25 13:56:18.830', '2026-12-25 13:56:18.830'),
(3, 'RESIDENT', 'Residente', 'Propietario o residente con acceso a sus servicios.', '2026-12-25 13:56:18.834', '2026-12-25 13:56:18.834'),
(4, 'SECURITY', 'Seguridad', 'Control de acceso e invitados.', '2026-12-25 13:56:18.837', '2026-12-25 13:56:18.837'),
(5, 'STAFF', 'Personal', 'Atención de reclamos, incidencias y comunicados.', '2026-12-25 13:56:18.839', '2026-12-25 13:56:18.839');

INSERT INTO `permissions` (`id`, `code`, `module`, `action`, `description`, `created_at`, `updated_at`) VALUES
(1, 'users.read', 'users', 'read', 'Consultar usuarios.', '2026-12-25 13:56:18.844', '2026-12-25 13:56:18.844'),
(2, 'users.manage', 'users', 'manage', 'Crear, editar y suspender usuarios.', '2026-12-25 13:56:18.848', '2026-12-25 13:56:18.848'),
(3, 'roles.manage', 'roles', 'manage', 'Administrar roles y permisos.', '2026-12-25 13:56:18.850', '2026-12-25 13:56:18.850'),
(4, 'properties.read', 'properties', 'read', 'Consultar propiedades vinculadas.', '2026-12-25 13:56:18.852', '2026-12-25 13:56:18.852'),
(5, 'properties.manage', 'properties', 'manage', 'Revisar y administrar vínculos de propiedades.', '2026-12-25 13:56:18.855', '2026-12-25 13:56:18.855'),
(6, 'receipts.read', 'receipts', 'read', 'Consultar recibos.', '2026-12-25 13:56:18.860', '2026-12-25 13:56:18.860'),
(7, 'services.read', 'services', 'read', 'Consultar lecturas de agua y electricidad.', '2026-12-25 13:56:18.862', '2026-12-25 13:56:18.862'),
(8, 'visitors.read', 'visitors', 'read', 'Consultar invitados.', '2026-12-25 13:56:18.865', '2026-12-25 13:56:18.865'),
(9, 'visitors.create', 'visitors', 'create', 'Registrar invitados.', '2026-12-25 13:56:18.867', '2026-12-25 13:56:18.867'),
(10, 'visitors.manage', 'visitors', 'manage', 'Modificar, autorizar y cancelar invitados.', '2026-12-25 13:56:18.868', '2026-12-25 13:56:18.868'),
(11, 'visitors.validate', 'visitors', 'validate', 'Validar códigos QR y registrar ingreso o salida.', '2026-12-25 13:56:18.870', '2026-12-25 13:56:18.870'),
(12, 'news.read', 'news', 'read', 'Consultar noticias y comunicados.', '2026-12-25 13:56:18.872', '2026-12-25 13:56:18.872'),
(13, 'news.manage', 'news', 'manage', 'Publicar, editar y desactivar noticias.', '2026-12-25 13:56:18.875', '2026-12-25 13:56:18.875'),
(14, 'complaints.read', 'complaints', 'read', 'Consultar reclamos.', '2026-12-25 13:56:18.877', '2026-12-25 13:56:18.877'),
(15, 'complaints.create', 'complaints', 'create', 'Registrar reclamos.', '2026-12-25 13:56:18.879', '2026-12-25 13:56:18.879'),
(16, 'complaints.manage', 'complaints', 'manage', 'Responder y cambiar el estado de reclamos.', '2026-12-25 13:56:18.880', '2026-12-25 13:56:18.880'),
(17, 'observations.read', 'observations', 'read', 'Consultar observaciones.', '2026-12-25 13:56:18.882', '2026-12-25 13:56:18.882'),
(18, 'observations.create', 'observations', 'create', 'Registrar observaciones.', '2026-12-25 13:56:18.883', '2026-12-25 13:56:18.883'),
(19, 'observations.manage', 'observations', 'manage', 'Dar seguimiento a observaciones.', '2026-12-25 13:56:18.885', '2026-12-25 13:56:18.885'),
(20, 'suggestions.read', 'suggestions', 'read', 'Consultar recomendaciones.', '2026-12-25 13:56:18.887', '2026-12-25 13:56:18.887'),
(21, 'suggestions.create', 'suggestions', 'create', 'Registrar recomendaciones.', '2026-12-25 13:56:18.889', '2026-12-25 13:56:18.889'),
(22, 'suggestions.manage', 'suggestions', 'manage', 'Responder recomendaciones.', '2026-12-25 13:56:18.893', '2026-12-25 13:56:18.893'),
(23, 'incidents.read', 'incidents', 'read', 'Consultar incidencias.', '2026-12-25 13:56:18.895', '2026-12-25 13:56:18.895'),
(24, 'incidents.create', 'incidents', 'create', 'Reportar incidencias.', '2026-12-25 13:56:18.897', '2026-12-25 13:56:18.897'),
(25, 'incidents.manage', 'incidents', 'manage', 'Asignar y actualizar incidencias.', '2026-12-25 13:56:18.899', '2026-12-25 13:56:18.899'),
(26, 'notifications.manage', 'notifications', 'manage', 'Administrar y enviar notificaciones.', '2026-12-25 13:56:18.901', '2026-12-25 13:56:18.901'),
(27, 'uploads.create', 'uploads', 'create', 'Subir archivos y fotografías.', '2026-12-25 13:56:18.902', '2026-12-25 13:56:18.902'),
(28, 'audit.read', 'audit', 'read', 'Consultar la auditoría.', '2026-12-25 13:56:18.904', '2026-12-25 13:56:18.904'),
(29, 'admin.manage', 'admin', 'manage', 'Acceso a funciones administrativas generales.', '2026-12-25 13:56:18.905', '2026-12-25 13:56:18.905');

INSERT INTO `role_permissions` (`role_id`, `permission_id`, `created_at`) VALUES
(1, 1, '2026-12-25 13:56:18.912'),
(1, 2, '2026-12-25 13:56:18.916'),
(1, 3, '2026-12-25 13:56:18.919'),
(1, 4, '2026-12-25 13:56:18.921'),
(1, 5, '2026-12-25 13:56:18.925'),
(1, 6, '2026-12-25 13:56:18.928'),
(1, 7, '2026-12-25 13:56:18.930'),
(1, 8, '2026-12-25 13:56:18.932'),
(1, 9, '2026-12-25 13:56:18.935'),
(1, 10, '2026-12-25 13:56:18.936'),
(1, 11, '2026-12-25 13:56:18.938'),
(1, 12, '2026-12-25 13:56:18.944'),
(1, 13, '2026-12-25 13:56:18.946'),
(1, 14, '2026-12-25 13:56:18.948'),
(1, 15, '2026-12-25 13:56:18.949'),
(1, 16, '2026-12-25 13:56:18.951'),
(1, 17, '2026-12-25 13:56:18.954'),
(1, 18, '2026-12-25 13:56:18.956'),
(1, 19, '2026-12-25 13:56:18.960'),
(1, 20, '2026-12-25 13:56:18.963'),
(1, 21, '2026-12-25 13:56:18.965'),
(1, 22, '2026-12-25 13:56:18.967'),
(1, 23, '2026-12-25 13:56:18.969'),
(1, 24, '2026-12-25 13:56:18.970'),
(1, 25, '2026-12-25 13:56:18.972'),
(1, 26, '2026-12-25 13:56:18.978'),
(1, 27, '2026-12-25 13:56:18.982'),
(1, 28, '2026-12-25 13:56:18.984'),
(1, 29, '2026-12-25 13:56:18.987'),
(2, 1, '2026-12-25 13:56:18.991'),
(2, 2, '2026-12-25 13:56:18.995'),
(2, 4, '2026-12-25 13:56:18.998'),
(2, 5, '2026-12-25 13:56:19.000'),
(2, 6, '2026-12-25 13:56:19.002'),
(2, 7, '2026-12-25 13:56:19.003'),
(2, 8, '2026-12-25 13:56:19.006'),
(2, 9, '2026-12-25 13:56:19.011'),
(2, 10, '2026-12-25 13:56:19.014'),
(2, 11, '2026-12-25 13:56:19.016'),
(2, 12, '2026-12-25 13:56:19.018'),
(2, 13, '2026-12-25 13:56:19.019'),
(2, 14, '2026-12-25 13:56:19.021'),
(2, 15, '2026-12-25 13:56:19.023'),
(2, 16, '2026-12-25 13:56:19.027'),
(2, 17, '2026-12-25 13:56:19.028'),
(2, 18, '2026-12-25 13:56:19.030'),
(2, 19, '2026-12-25 13:56:19.032'),
(2, 20, '2026-12-25 13:56:19.034'),
(2, 21, '2026-12-25 13:56:19.036'),
(2, 22, '2026-12-25 13:56:19.038'),
(2, 23, '2026-12-25 13:56:19.040'),
(2, 24, '2026-12-25 13:56:19.044'),
(2, 25, '2026-12-25 13:56:19.046'),
(2, 26, '2026-12-25 13:56:19.048'),
(2, 27, '2026-12-25 13:56:19.050'),
(2, 28, '2026-12-25 13:56:19.052'),
(2, 29, '2026-12-25 13:56:19.054'),
(3, 4, '2026-12-25 13:56:19.059'),
(3, 6, '2026-12-25 13:56:19.062'),
(3, 7, '2026-12-25 13:56:19.064'),
(3, 8, '2026-12-25 13:56:19.066'),
(3, 9, '2026-12-25 13:56:19.068'),
(3, 12, '2026-12-25 13:56:19.071'),
(3, 14, '2026-12-25 13:56:19.075'),
(3, 15, '2026-12-25 13:56:19.077'),
(3, 17, '2026-12-25 13:56:19.079'),
(3, 18, '2026-12-25 13:56:19.082'),
(3, 20, '2026-12-25 13:56:19.083'),
(3, 21, '2026-12-25 13:56:19.085'),
(3, 23, '2026-12-25 13:56:19.087'),
(3, 24, '2026-12-25 13:56:19.092'),
(3, 27, '2026-12-25 13:56:19.094'),
(4, 4, '2026-12-25 13:56:19.096'),
(4, 8, '2026-12-25 13:56:19.098'),
(4, 9, '2026-12-25 13:56:19.100'),
(4, 10, '2026-12-25 13:56:19.102'),
(4, 11, '2026-12-25 13:56:19.104'),
(4, 12, '2026-12-25 13:56:19.113'),
(4, 23, '2026-12-25 13:56:19.109'),
(4, 24, '2026-12-25 13:56:19.111'),
(5, 4, '2026-12-25 13:56:19.115'),
(5, 6, '2026-12-25 13:56:19.116'),
(5, 7, '2026-12-25 13:56:19.118'),
(5, 8, '2026-12-25 13:56:19.120'),
(5, 10, '2026-12-25 13:56:19.123'),
(5, 12, '2026-12-25 13:56:19.128'),
(5, 13, '2026-12-25 13:56:19.130'),
(5, 14, '2026-12-25 13:56:19.132'),
(5, 16, '2026-12-25 13:56:19.134'),
(5, 17, '2026-12-25 13:56:19.135'),
(5, 19, '2026-12-25 13:56:19.138'),
(5, 20, '2026-12-25 13:56:19.142'),
(5, 22, '2026-12-25 13:56:19.144'),
(5, 23, '2026-12-25 13:56:19.146'),
(5, 24, '2026-12-25 13:56:19.149'),
(5, 25, '2026-12-25 13:56:19.150'),
(5, 27, '2026-12-25 13:56:19.153');

INSERT INTO `users` (`id`, `role_id`, `first_name`, `last_name`, `dni`, `email`, `phone`, `password_hash`, `status`, `last_login_at`, `created_at`, `updated_at`) VALUES
(1, 1, 'Super', 'Administrador', '90000001', 'superadmin@playahonda.test', '900000001', '$argon2id$v=19$m=65536,t=3,p=4$Rnc1AHcEOmzoKvXuqaEkUw$b3kLnCQOWFpyO9J/aRi4fdNRbkxuOlBRd2aO3RdBhfA', 'ACTIVE', '2026-12-27 23:53:56.000', '2026-12-25 13:56:19.239', '2026-12-27 23:53:56.000'),
(2, 2, 'Administrador', 'Demo', '90000002', 'admin@playahonda.test', '900000002', '$argon2id$v=19$m=65536,t=3,p=4$A0JsBmcV0w73/ck2lOiVRA$DuWGvw+sqWWGdne0rfsWl2DcKnZZjB0+1MyEXv8gmk4', 'ACTIVE', '2026-12-27 23:54:24.000', '2026-12-25 13:56:19.321', '2026-12-27 23:54:25.000'),
(3, 3, 'Residente', 'Demo', '90000003', 'residente@playahonda.test', '900000003', '$argon2id$v=19$m=65536,t=3,p=4$obFl/yLLkN1d/bWcWfsydA$NCtMNAzJ9C3o0QUzwEiPIU+PwfbyZANd2ZRgLbYWXIs', 'ACTIVE', '2026-12-27 23:54:24.000', '2026-12-25 13:56:19.400', '2026-12-27 23:54:24.000'),
(4, 4, 'Seguridad', 'Demo', '90000004', 'seguridad@playahonda.test', '900000004', '$argon2id$v=19$m=65536,t=3,p=4$THweylPuzXIuiC4omo11Wg$Gi5G8/BbprTVoKOxYBt7Hh0oxD2UKHESXASmst0AuKw', 'ACTIVE', '2026-12-27 23:54:20.000', '2026-12-25 13:56:19.476', '2026-12-27 23:54:20.000'),
(5, 5, 'Personal', 'Demo', '90000005', 'staff@playahonda.test', '900000005', '$argon2id$v=19$m=65536,t=3,p=4$uwgjKyTewvnKEprK+8WNBQ$kxu4+PCLwxXaPa5nfI80gqr/4TNrd1vc5u2WvrF82KA', 'ACTIVE', '2026-12-27 23:54:25.000', '2026-12-25 13:56:19.549', '2026-12-27 23:54:25.000');

INSERT INTO `news` (`id`, `title`, `summary`, `content`, `image_url`, `category`, `author_user_id`, `status`, `is_featured`, `published_at`, `created_at`, `updated_at`) VALUES
(1, 'Bienvenidos a la nueva app de Playa Honda', 'Noticia de demostración de la aplicación móvil de Playa Honda.', 'Este contenido es ficticio y sirve para probar el módulo de noticias en desarrollo. Aquí se publicarán los comunicados y novedades de la administración.', NULL, 'INFORMACION_GENERAL', 2, 'PUBLISHED', 1, '2026-12-25 13:56:19.000', '2026-12-25 13:56:19.560', '2026-12-25 13:56:19.560');

INSERT INTO `notifications` (`id`, `user_id`, `title`, `body`, `type`, `data`, `is_read`, `read_at`, `created_at`, `updated_at`) VALUES
(1, 3, 'Bienvenido a la app', 'Tu cuenta de demostración está lista.', 'DEMO', '{"source": "seed"}', 0, NULL, '2026-12-25 13:56:19.568', '2026-12-25 13:56:19.568');

INSERT INTO `migrations` (`id`, `timestamp`, `name`) VALUES
(2, 1798230000000, 'InitialSchema1798230000000');

SET FOREIGN_KEY_CHECKS = 1;

-- Fin del script.
