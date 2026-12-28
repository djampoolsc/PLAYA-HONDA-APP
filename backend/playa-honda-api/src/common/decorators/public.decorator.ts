import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Marca una ruta o controlador como público (no requiere token de acceso). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
