import { runResidentSeeds } from './seed-residents.js';

async function main(): Promise<void> {
  const summary = await runResidentSeeds();
  console.log('Residentes registrados:', summary);
}

main().catch((error: unknown) => {
  console.error('Error al registrar residentes:', error);
  process.exitCode = 1;
});
