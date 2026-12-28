import { Controller, Get, NotFoundException, Param } from '@nestjs/common';

import { query } from '../database.js';
import { toDateKey } from '../format.js';

interface BoletinRow {
  id_boletin: number;
  nombre: string | null;
  fe_creacion: string | null;
}

interface ComunicadoRow {
  id_comunicado: number;
  nombre: string | null;
  fe_creacion: string | null;
}

interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content: string[];
  category: string;
  publishedAt: string;
  author: string;
  featured?: boolean;
}

const AUTHOR = 'Administración Playa Honda';

function mapBoletin(row: BoletinRow): NewsItem {
  const title = (row.nombre ?? 'Boletín informativo').trim();
  return {
    id: `boletin-${row.id_boletin}`,
    title,
    summary: `Boletín informativo del condominio: ${title}.`,
    content: [
      title,
      'Este boletín fue publicado por la administración del Condominio Playa La Honda.',
      'Puedes consultar el documento completo en la sección de boletines de la administración.',
    ],
    category: 'administracion',
    publishedAt: toDateKey(row.fe_creacion),
    author: AUTHOR,
  };
}

function mapComunicado(row: ComunicadoRow): NewsItem {
  const title = (row.nombre ?? 'Comunicado').trim();
  return {
    id: `comunicado-${row.id_comunicado}`,
    title,
    summary: `Comunicado oficial del condominio: ${title}.`,
    content: [
      title,
      'Comunicado emitido por la administración del Condominio Playa La Honda.',
      'Puedes consultar la imagen completa del comunicado en la sección de comunicados de la administración.',
    ],
    category: 'comunicados',
    publishedAt: toDateKey(row.fe_creacion),
    author: AUTHOR,
  };
}

async function loadAllNews(): Promise<NewsItem[]> {
  const [boletines, comunicados] = await Promise.all([
    query<BoletinRow[]>('SELECT id_boletin, nombre, fe_creacion FROM Boletines ORDER BY fe_creacion DESC'),
    query<ComunicadoRow[]>('SELECT id_comunicado, nombre, fe_creacion FROM Comunicados ORDER BY fe_creacion DESC'),
  ]);

  const items = [...boletines.map(mapBoletin), ...comunicados.map(mapComunicado)].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );

  if (items.length > 0) {
    items[0].featured = true;
  }
  return items;
}

@Controller('news')
export class NewsController {
  @Get()
  async list(): Promise<NewsItem[]> {
    return loadAllNews();
  }

  @Get(':id')
  async detail(@Param('id') id: string): Promise<NewsItem> {
    const match = /^(boletin|comunicado)-(\d+)$/.exec(id);
    if (!match) {
      throw new NotFoundException('La noticia que buscas no existe o ya no está disponible.');
    }
    const numericId = Number(match[2]);

    if (match[1] === 'boletin') {
      const rows = await query<BoletinRow[]>(
        'SELECT id_boletin, nombre, fe_creacion FROM Boletines WHERE id_boletin = ? LIMIT 1',
        [numericId],
      );
      if (rows.length === 0) {
        throw new NotFoundException('La noticia que buscas no existe o ya no está disponible.');
      }
      return mapBoletin(rows[0]);
    }

    const rows = await query<ComunicadoRow[]>(
      'SELECT id_comunicado, nombre, fe_creacion FROM Comunicados WHERE id_comunicado = ? LIMIT 1',
      [numericId],
    );
    if (rows.length === 0) {
      throw new NotFoundException('La noticia que buscas no existe o ya no está disponible.');
    }
    return mapComunicado(rows[0]);
  }
}
