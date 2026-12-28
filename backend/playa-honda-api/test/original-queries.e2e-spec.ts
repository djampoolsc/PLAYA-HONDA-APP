import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';

import { databaseConfig } from '../src/config/database.config.js';
import { validateEnvironment } from '../src/config/validation.config.js';
import { OriginalDatabaseIntegrationModule } from '../src/integrations/original-database/original-database.module.js';
import { OriginalDatabaseService } from '../src/integrations/original-database/original-database.service.js';
import { OriginalNewsQueryService } from '../src/integrations/original-database/original-news-query.service.js';
import { OriginalPropertiesQueryService } from '../src/integrations/original-database/original-properties-query.service.js';
import { OriginalReceiptsQueryService } from '../src/integrations/original-database/original-receipts-query.service.js';
import { OriginalServicesQueryService } from '../src/integrations/original-database/original-services-query.service.js';

interface SamplePropertyRow {
  codigo: string;
  id_propietario: number;
  documento: string;
}

interface SampleCodeRow {
  codigo: string;
  id_servicio?: number;
  id_cuota?: number;
  fecha?: string | null;
}

describe('Consultas de solo lectura a la base original (e2e)', () => {
  let moduleRef: TestingModule;
  let originalDatabase: OriginalDatabaseService;
  let properties: OriginalPropertiesQueryService;
  let receipts: OriginalReceiptsQueryService;
  let services: OriginalServicesQueryService;
  let news: OriginalNewsQueryService;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          cache: true,
          envFilePath: [`.env.${process.env.NODE_ENV ?? 'development'}`, '.env'],
          validate: validateEnvironment,
          load: [databaseConfig],
        }),
        OriginalDatabaseIntegrationModule,
      ],
    }).compile();

    await moduleRef.init();

    originalDatabase = moduleRef.get(OriginalDatabaseService);
    properties = moduleRef.get(OriginalPropertiesQueryService);
    receipts = moduleRef.get(OriginalReceiptsQueryService);
    services = moduleRef.get(OriginalServicesQueryService);
    news = moduleRef.get(OriginalNewsQueryService);
  });

  afterAll(async () => {
    await moduleRef?.close();
  });

  it('lista propiedades reales con paginación y búsqueda parametrizada', async () => {
    const rawCount = await originalDatabase.queryReadOnly<Array<{ total: number | string }>>(
      'SELECT COUNT(*) AS total FROM Propiedades',
    );
    const expectedTotal = Number(rawCount[0]?.total ?? 0);
    expect(expectedTotal).toBeGreaterThan(0);

    const firstPage = await properties.listProperties({ limit: 5, offset: 0 });
    expect(firstPage.total).toBe(expectedTotal);
    expect(firstPage.items).toHaveLength(5);
    expect(firstPage.items[0]).not.toHaveProperty('usuario');
    expect(firstPage.items[0]).not.toHaveProperty('clave');
    expect(firstPage.items[0]?.owner).not.toHaveProperty('clave');

    const secondPage = await properties.listProperties({ limit: 5, offset: 5 });
    expect(secondPage.items[0]?.propertyCode).not.toBe(firstPage.items[0]?.propertyCode);

    const injection = await properties.listProperties({ search: "' OR 1=1 --", limit: 1 });
    expect(injection.total).toBe(0);
    expect(injection.items).toHaveLength(0);
  });

  it('resuelve propiedad, propietario y verificación de titularidad', async () => {
    const rows = await originalDatabase.queryReadOnly<SamplePropertyRow[]>(
      `SELECT pr.codigo, pr.id_propietario, p.documento
         FROM Propiedades pr
         INNER JOIN Propietarios p ON p.id_propietario = pr.id_propietario
        WHERE LOWER(TRIM(COALESCE(p.estado, ''))) = 'activo'
          AND p.documento IS NOT NULL
          AND TRIM(p.documento) <> ''
        ORDER BY pr.codigo
        LIMIT 1`,
    );
    const sample = rows[0];
    expect(sample).toBeDefined();
    if (!sample) {
      return;
    }

    const property = await properties.findPropertyByCode(sample.codigo);
    expect(property).not.toBeNull();
    expect(property?.propertyCode).toBe(sample.codigo);
    expect(property?.ownerId).toBe(Number(sample.id_propietario));
    expect(property?.owner.document).toBe(sample.documento.trim());

    const owner = await properties.findOwnerById(Number(sample.id_propietario));
    expect(owner?.ownerId).toBe(Number(sample.id_propietario));
    expect(owner).not.toHaveProperty('clave');
    expect(owner).not.toHaveProperty('usuario');
    expect(owner).not.toHaveProperty('username');

    const byOwner = await properties.listPropertiesByOwnerId(Number(sample.id_propietario));
    expect(byOwner.some((item) => item.propertyCode === sample.codigo)).toBe(true);

    const byDocument = await properties.listPropertiesByDocument(sample.documento);
    expect(byDocument.some((item) => item.propertyCode === sample.codigo)).toBe(true);

    const ownership = await properties.findActiveOwnership(sample.documento, sample.codigo);
    expect(ownership).toMatchObject({
      propertyCode: sample.codigo,
      ownerId: Number(sample.id_propietario),
    });

    expect(await properties.findActiveOwnership('NO-EXISTE-DOC', sample.codigo)).toBeNull();
    expect(await properties.findPropertyByCode('NO-EXISTE-999')).toBeNull();

    const inactiveRows = await originalDatabase.queryReadOnly<SamplePropertyRow[]>(
      `SELECT pr.codigo, pr.id_propietario, p.documento
         FROM Propiedades pr
         INNER JOIN Propietarios p ON p.id_propietario = pr.id_propietario
        WHERE LOWER(TRIM(COALESCE(p.estado, ''))) <> 'activo'
          AND p.documento IS NOT NULL
          AND TRIM(p.documento) <> ''
        ORDER BY pr.codigo
        LIMIT 1`,
    );
    const inactive = inactiveRows[0];
    if (inactive) {
      expect(
        await properties.findActiveOwnership(inactive.documento, inactive.codigo),
      ).toBeNull();
    }
  });

  it('consulta recibos por propiedad con filtros, alcance y exclusión de ocultos', async () => {
    const rows = await originalDatabase.queryReadOnly<SampleCodeRow[]>(
      `SELECT c.codigo, c.id_cuota, c.fecha
         FROM Cuotas c
        WHERE c.codigo IS NOT NULL
          AND TRIM(c.codigo) <> ''
          AND LOWER(TRIM(COALESCE(c.oculto, ''))) <> 'si'
        ORDER BY c.id_cuota
        LIMIT 1`,
    );
    const sample = rows[0];
    expect(sample).toBeDefined();
    if (!sample) {
      return;
    }

    const list = await receipts.listReceiptsByPropertyCodes([sample.codigo], { limit: 2 });
    expect(list.total).toBeGreaterThan(0);
    expect(list.items.length).toBeLessThanOrEqual(2);
    expect(list.items.every((item) => item.propertyCode === sample.codigo)).toBe(true);

    const first = list.items[0];
    expect(first).toBeDefined();
    if (!first) {
      return;
    }
    expect(typeof first.amount).toBe('number');
    expect(typeof first.paidAmount).toBe('number');

    const detail = await receipts.findReceiptById(first.id, [sample.codigo]);
    expect(detail?.id).toBe(first.id);
    expect(await receipts.findReceiptById(first.id, ['__NO_EXISTE__'])).toBeNull();

    const untouched = await receipts.listReceiptsByPropertyCodes([]);
    expect(untouched).toEqual({ items: [], total: 0 });

    if (first.status) {
      const filtered = await receipts.listReceiptsByPropertyCodes([sample.codigo], {
        status: first.status,
        limit: 5,
      });
      expect(filtered.total).toBeGreaterThan(0);
      expect(filtered.items.every((item) => item.status === first.status)).toBe(true);
    }

    if (sample.fecha) {
      const sameDay = await receipts.listReceiptsByPropertyCodes([sample.codigo], {
        fromDate: sample.fecha,
        toDate: sample.fecha,
        limit: 10,
      });
      expect(sameDay.total).toBeGreaterThan(0);
      expect(sameDay.items.every((item) => item.issueDate === sample.fecha)).toBe(true);
    }

    const hiddenRows = await originalDatabase.queryReadOnly<Array<{ id_cuota: number }>>(
      `SELECT id_cuota FROM Cuotas WHERE LOWER(TRIM(COALESCE(oculto, ''))) = 'si' ORDER BY id_cuota LIMIT 1`,
    );
    const hidden = hiddenRows[0];
    if (hidden) {
      expect(await receipts.findReceiptById(Number(hidden.id_cuota))).toBeNull();
    }

    await expect(
      receipts.listReceiptsByPropertyCodes([sample.codigo], { fromDate: '2026-13-99' }),
    ).rejects.toThrow(/no es una fecha válida/);
    await expect(
      receipts.listReceiptsByPropertyCodes([sample.codigo], { toDate: '01-11-2026' }),
    ).rejects.toThrow(/AAAA-MM-DD/);
  });

  it('consulta lecturas de servicios por propiedad y por ID con alcance', async () => {
    const rows = await originalDatabase.queryReadOnly<SampleCodeRow[]>(
      `SELECT s.codigo, s.id_servicio, s.fecha
         FROM Servicios s
        WHERE s.codigo IS NOT NULL
          AND TRIM(s.codigo) <> ''
          AND (s.agua_lectura_final IS NOT NULL OR s.luz_lectura_final IS NOT NULL)
        ORDER BY s.id_servicio DESC
        LIMIT 1`,
    );
    const sample = rows[0];
    expect(sample).toBeDefined();
    if (!sample) {
      return;
    }

    const list = await services.listServiceReadingsByPropertyCodes([sample.codigo], {
      onlyWithReadings: true,
      limit: 2,
    });
    expect(list.total).toBeGreaterThan(0);
    expect(list.items.length).toBeLessThanOrEqual(2);
    expect(list.items.every((item) => item.propertyCode === sample.codigo)).toBe(true);

    const first = list.items[0];
    expect(first?.electricity).toBeTypeOf('object');
    expect(first?.water).toBeTypeOf('object');

    const detail = await services.findServiceReadingById(Number(sample.id_servicio), [
      sample.codigo,
    ]);
    expect(detail?.id).toBe(Number(sample.id_servicio));
    expect(
      await services.findServiceReadingById(Number(sample.id_servicio), ['__NO_EXISTE__']),
    ).toBeNull();

    const withReadings = await services.listServiceReadingsByPropertyCodes([sample.codigo], {
      onlyWithReadings: true,
      limit: 100,
    });
    for (const item of withReadings.items) {
      const values = [
        item.electricity.readingStart,
        item.electricity.readingEnd,
        item.electricity.consumption,
        item.water.readingStart,
        item.water.readingEnd,
        item.water.consumption,
      ];
      expect(values.some((value) => value !== null)).toBe(true);
    }
  });

  it('consulta boletines y comunicados de la intranet', async () => {
    const bulletins = await news.listBulletins({ limit: 2 });
    expect(bulletins.total).toBeGreaterThan(0);
    expect(bulletins.items.length).toBeLessThanOrEqual(2);
    const bulletin = bulletins.items[0];
    expect(bulletin).toBeDefined();
    if (bulletin) {
      expect((await news.findBulletinById(bulletin.id))?.title).toBe(bulletin.title);
    }
    expect(await news.findBulletinById(999_999_999)).toBeNull();

    const announcements = await news.listAnnouncements({ limit: 2 });
    expect(announcements.total).toBeGreaterThan(0);
    const announcement = announcements.items[0];
    expect(announcement).toBeDefined();
    if (announcement) {
      expect((await news.findAnnouncementById(announcement.id))?.title).toBe(
        announcement.title,
      );
    }
    expect(await news.findAnnouncementById(999_999_999)).toBeNull();
  });
});
