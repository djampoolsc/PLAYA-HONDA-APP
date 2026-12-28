import dataSource from '../data-source.js';
import { runSeeds } from './seed-runner.js';

async function main(): Promise<void> {
  await dataSource.initialize();
  try {
    const summary = await runSeeds(dataSource);
    console.log('Semillas aplicadas:', summary);
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error: unknown) => {
  console.error('Error al ejecutar las semillas:', error);
  process.exitCode = 1;
});
