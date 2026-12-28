import { BadRequestException, Body, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { createHash } from 'node:crypto';

import { query } from '../database.js';
import { findOwnerById, toSessionUser } from './owners.js';
import { signToken } from './token.js';

interface LoginBody {
  identifier?: string;
  password?: string;
}

interface RegisterBody {
  firstName?: string;
  lastName?: string;
  dni?: string;
  propertyNumber?: string;
  email?: string;
  phone?: string;
  password?: string;
}

/** Replica el saneamiento de la intranet PHP antes de calcular MD5. */
function cleanLoginData(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[-/=,():;'"()]/g, ' ')
    .replace(/ or /g, ' ')
    .replace(/ and /g, ' ')
    .replace(/ {2}/g, ' ')
    .trim();
}

function md5(value: string): string {
  return createHash('md5').update(value).digest('hex');
}

@Controller('auth')
export class AuthController {
  @Post('login')
  @HttpCode(200)
  async login(@Body() body: LoginBody) {
    const identifier = String(body.identifier ?? '').trim();
    const password = String(body.password ?? '').trim();
    if (!identifier || !password) {
      throw new BadRequestException('Ingresa tu usuario y contraseña.');
    }

    const cleaned = cleanLoginData(password);
    const hashes = [md5(cleaned), md5(password)];
    const lower = identifier.toLowerCase();

    const rows = await query<{ id_propietario: number }[]>(
      `SELECT id_propietario
         FROM Propietarios
        WHERE estado = 'activo'
          AND (LOWER(usuario) = ? OR documento = ? OR LOWER(email) = ?)
          AND clave IN (?, ?)
        LIMIT 1`,
      [lower, identifier, lower, hashes[0], hashes[1]],
    );

    if (rows.length === 0) {
      throw new UnauthorizedException('Usuario o contraseña incorrectos.');
    }

    const ownerId = rows[0].id_propietario;
    const owner = await findOwnerById(ownerId);
    if (!owner) {
      throw new UnauthorizedException('Usuario o contraseña incorrectos.');
    }

    return { token: signToken(ownerId), user: toSessionUser(owner) };
  }

  @Post('register')
  @HttpCode(200)
  async register(@Body() body: RegisterBody) {
    const dni = String(body.dni ?? '').trim();
    const propertyNumber = String(body.propertyNumber ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = String(body.phone ?? '').trim();
    const password = String(body.password ?? '').trim();

    if (!dni || !email || !password) {
      throw new BadRequestException('Completa tu DNI, correo y contraseña.');
    }

    const owners = await query<{ id_propietario: number; estado: string | null }[]>(
      `SELECT p.id_propietario, p.estado
         FROM Propietarios p
        WHERE p.documento = ?
          AND (
            ? = ''
            OR EXISTS (
              SELECT 1 FROM Propiedades pr
               WHERE pr.id_propietario = p.id_propietario
                 AND (pr.codigo = ? OR pr.partida = ? OR pr.codigo = ?)
            )
          )
        LIMIT 1`,
      [dni, propertyNumber, propertyNumber, propertyNumber, propertyNumber.toUpperCase()],
    );

    if (owners.length === 0) {
      throw new BadRequestException(
        'No encontramos un propietario con ese DNI y número de propiedad. Verifica los datos o consulta con administración.',
      );
    }
    if (owners[0].estado !== 'activo') {
      throw new BadRequestException('Tu cuenta de propietario no está activa. Consulta con administración.');
    }

    const ownerId = owners[0].id_propietario;
    const taken = await query<{ id_propietario: number }[]>(
      'SELECT id_propietario FROM Propietarios WHERE LOWER(usuario) = ? AND id_propietario <> ? LIMIT 1',
      [email, ownerId],
    );
    if (taken.length > 0) {
      throw new BadRequestException('Ese correo ya está registrado por otro propietario.');
    }

    await query(
      `UPDATE Propietarios
          SET usuario = ?,
              clave = ?,
              email = COALESCE(NULLIF(email, ''), ?),
              telefono = COALESCE(NULLIF(telefono, ''), ?),
              fe_actualizado = NOW()
        WHERE id_propietario = ?`,
      [email, md5(cleanLoginData(password)), email, phone || null, ownerId],
    );
    await query(
      `INSERT INTO Log_Usuarios (usuario, id_propietario, accion, fecha)
       VALUES (?, ?, 'Alta usuario desde app movil', NOW())`,
      [email, ownerId],
    );

    const owner = await findOwnerById(ownerId);
    if (!owner) {
      throw new BadRequestException('No se pudo cargar tu cuenta.');
    }
    return { token: signToken(ownerId), user: toSessionUser(owner) };
  }

  @Post('forgot-password')
  @HttpCode(200)
  forgotPassword(@Body() body: { email?: string }) {
    const email = String(body.email ?? '').trim();
    if (!email) {
      throw new BadRequestException('Ingresa tu correo electrónico.');
    }
    return { message: 'Si el correo está registrado, la administración te enviará las instrucciones de recuperación.' };
  }
}
