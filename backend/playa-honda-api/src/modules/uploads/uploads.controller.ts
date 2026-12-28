import {
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';

import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { getRequestContext } from '../../common/utils/request-context.js';
import type { UploadedFilePayload } from './uploads.types.js';
import { UploadsService } from './uploads.service.js';

/** Límite duro de multer; el límite real configurable se valida en el servicio. */
const HARD_MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

function buildContentDisposition(filename: string): string {
  const ascii = filename.replace(/[^\w.\- ]/g, '_');
  return `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

@ApiTags('Uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post()
  @RequirePermissions('uploads.create')
  @HttpCode(201)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: HARD_MAX_FILE_SIZE_BYTES, files: 1 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Imagen JPG, PNG, WEBP o GIF, o PDF.',
        },
      },
    },
  })
  @ResponseMessage('Archivo subido correctamente.')
  @ApiOperation({
    summary: 'Subir un archivo o fotografía',
    description:
      'Recibe multipart/form-data en el campo file. Guarda el archivo en disco local y devuelve su id para adjuntarlo como evidencia con POST /{complaints|observations|suggestions|incidents}/:id/attachments.',
  })
  @ApiResponse({ status: 400, description: 'Archivo ausente, vacío, no permitido o demasiado grande.' })
  @ApiResponse({ status: 403, description: 'Sin permiso uploads.create.' })
  upload(
    @CurrentUser() actor: AuthenticatedUser,
    @UploadedFile() file: UploadedFilePayload | undefined,
    @Req() request: Request,
  ) {
    return this.uploadsService.upload(actor, file, getRequestContext(request));
  }

  @Get(':id/download')
  @RequirePermissions('uploads.create')
  @ApiOperation({
    summary: 'Descargar un archivo subido',
    description:
      'Solo el usuario que subió el archivo o un usuario con permisos de gestión de reclamos, observaciones, recomendaciones o incidencias. Devuelve el contenido binario.',
  })
  @ApiResponse({ status: 404, description: 'Archivo no encontrado.' })
  async download(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Res() response: Response,
  ): Promise<void> {
    const { upload, content } = await this.uploadsService.getFileForDownload(actor, id);
    response.setHeader('Content-Type', upload.mimeType);
    response.setHeader('Content-Length', String(content.length));
    response.setHeader('Content-Disposition', buildContentDisposition(upload.originalName));
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.end(content);
  }
}
