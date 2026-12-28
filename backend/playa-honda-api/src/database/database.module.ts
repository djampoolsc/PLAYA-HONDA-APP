import { Module } from '@nestjs/common';

import { AppDatabaseModule } from './app/app-database.module.js';
import { OriginalDatabaseModule } from './original/original-database.module.js';

@Module({
  imports: [AppDatabaseModule, OriginalDatabaseModule],
  exports: [AppDatabaseModule, OriginalDatabaseModule],
})
export class DatabaseModule {}
