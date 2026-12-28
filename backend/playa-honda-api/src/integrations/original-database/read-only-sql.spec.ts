import type { DataSource } from 'typeorm';

import { OriginalDatabaseService } from './original-database.service.js';
import { assertReadOnlySql } from './read-only-sql.js';

describe('assertReadOnlySql', () => {
  it.each([
    'SELECT id_boletin, nombre FROM Boletines WHERE id_boletin = ?',
    'WITH recientes AS (SELECT id_boletin, nombre FROM Boletines) SELECT * FROM recientes',
    'SHOW TABLES',
    'EXPLAIN SELECT * FROM Propietarios WHERE id_propietario = ?',
    'DESCRIBE Propietarios',
    "SELECT 'eliminar; update' AS texto FROM Boletines",
  ])('permite consultas de lectura: %s', (sql) => {
    expect(() => assertReadOnlySql(sql)).not.toThrow();
  });

  it.each([
    "INSERT INTO Boletines (nombre) VALUES ('x')",
    "UPDATE Propietarios SET email = 'x' WHERE id_propietario = 1",
    'DELETE FROM visitantes WHERE id_visitante = 1',
    'DROP TABLE Boletines',
    'ALTER TABLE Boletines ADD COLUMN x INT',
    'CREATE TABLE nueva (id INT)',
    'TRUNCATE TABLE Boletines',
    'SELECT 1; DROP TABLE Boletines',
    "SELECT * INTO OUTFILE '/tmp/x' FROM Boletines",
    'SELECT * FROM Boletines FOR UPDATE',
    '/*!50000 SELECT 1 */',
    'SET GLOBAL read_only = 0',
    'CALL procedimiento()',
    'WITH x AS (SELECT 1) DELETE FROM Boletines',
    '',
  ])('rechaza consultas de escritura o peligrosas: %s', (sql) => {
    expect(() => assertReadOnlySql(sql)).toThrow();
  });
});

describe('OriginalDatabaseService', () => {
  it('ejecuta consultas de lectura parametrizadas', async () => {
    const query = vi.fn().mockResolvedValue([{ total: 1 }]);
    const service = new OriginalDatabaseService({ query } as unknown as DataSource);

    await expect(
      service.queryReadOnly('SELECT COUNT(*) AS total FROM Boletines WHERE nombre LIKE ?', ['%aviso%']),
    ).resolves.toEqual([{ total: 1 }]);
    expect(query).toHaveBeenCalledWith(
      'SELECT COUNT(*) AS total FROM Boletines WHERE nombre LIKE ?',
      ['%aviso%'],
    );
  });

  it('rechaza escrituras antes de llamar a la base de datos', async () => {
    const query = vi.fn();
    const service = new OriginalDatabaseService({ query } as unknown as DataSource);

    await expect(service.queryReadOnly('DELETE FROM Boletines')).rejects.toThrow(/lectura/);
    expect(query).not.toHaveBeenCalled();
  });
});
