import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Param,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';

import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { getRequestContext } from '../../common/utils/request-context.js';
import { AuthService } from './auth.service.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { LogoutDto } from './dto/logout.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { DeleteAccountDto } from './dto/delete-account.dto.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(201)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ResponseMessage('Solicitud de registro creada correctamente.')
  @ApiOperation({
    summary: 'Registrar una solicitud de cuenta',
    description:
      'Crea un usuario con estado PENDING y rol RESIDENT. Si se envía propertyCode o partida, ' +
      'se verifica el DNI contra la base original y se crea un vínculo PENDING. La cuenta no puede iniciar sesión hasta ser aprobada.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos o propiedad no verificada.' })
  @ApiResponse({ status: 409, description: 'El correo o DNI ya está registrado.' })
  register(@Body() dto: RegisterDto, @Req() request: Request) {
    return this.authService.register(dto, getRequestContext(request));
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ResponseMessage('Inicio de sesión correcto.')
  @ApiOperation({ summary: 'Iniciar sesión con correo o DNI y contraseña' })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas.' })
  @ApiResponse({ status: 403, description: 'Cuenta pendiente o no activa.' })
  login(@Body() dto: LoginDto, @Req() request: Request) {
    return this.authService.login(dto, getRequestContext(request));
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ResponseMessage('Tokens renovados correctamente.')
  @ApiOperation({
    summary: 'Renovar tokens',
    description:
      'Rota el refresh token: revoca la sesión anterior y crea una nueva. Reutilizar un token ya revocado cierra todas las sesiones del usuario.',
  })
  @ApiResponse({ status: 401, description: 'Refresh token inválido, revocado o expirado.' })
  refresh(@Body() dto: RefreshTokenDto, @Req() request: Request) {
    return this.authService.refresh(dto, getRequestContext(request));
  }

  @Post('logout')
  @HttpCode(200)
  @ApiBearerAuth()
  @ResponseMessage('Sesión cerrada correctamente.')
  @ApiOperation({ summary: 'Cerrar la sesión actual (y opcionalmente otro refresh token)' })
  logout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: LogoutDto,
    @Req() request: Request,
  ) {
    return this.authService.logout(user, dto.refreshToken, getRequestContext(request));
  }

  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar el perfil del usuario autenticado' })
  profile(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getProfile(user);
  }

  @Get('export')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Exportar los datos personales del usuario autenticado.' })
  exportData(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.exportData(user);
  }

  @Delete('account')
  @HttpCode(200)
  @ApiBearerAuth()
  @ResponseMessage('Cuenta anonimizada y cerrada.')
  deleteAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: DeleteAccountDto,
    @Req() request: Request,
  ) {
    return this.authService.deleteAccount(user, dto.password, getRequestContext(request));
  }

  @Post('mfa/setup')
  @HttpCode(200)
  @ApiBearerAuth()
  @RequirePermissions('admin.manage')
  setupMfa(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.setupMfa(user);
  }

  @Post('mfa/enable')
  @HttpCode(200)
  @ApiBearerAuth()
  @RequirePermissions('admin.manage')
  enableMfa(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: { otp: string },
  ) {
    return this.authService.enableMfa(user, dto.otp);
  }

  @Get('sessions')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar las sesiones activas del usuario' })
  sessions(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.listSessions(user);
  }

  @Delete('sessions/:id')
  @HttpCode(200)
  @ApiBearerAuth()
  @ResponseMessage('Sesión revocada correctamente.')
  revokeSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') sessionId: string,
  ) {
    return this.authService.revokeSession(user, sessionId);
  }

  @Delete('sessions')
  @HttpCode(200)
  @ApiBearerAuth()
  @ResponseMessage('Todas las sesiones fueron cerradas.')
  revokeAllSessions(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.revokeAllSessions(user);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ResponseMessage('Si el correo está registrado, recibirás las instrucciones de recuperación.')
  @ApiOperation({
    summary: 'Solicitar recuperación de contraseña',
    description:
      'Respuesta genérica para no revelar si el correo existe. El envío por correo se integrará más adelante.',
  })
  forgotPassword(@Body() dto: ForgotPasswordDto, @Req() request: Request) {
    return this.authService.forgotPassword(dto, getRequestContext(request));
  }

  @Public()
  @Post('reset-password')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ResponseMessage('Contraseña actualizada correctamente.')
  @ApiOperation({ summary: 'Restablecer la contraseña con un token de recuperación' })
  @ApiResponse({ status: 400, description: 'Token inválido o expirado.' })
  resetPassword(@Body() dto: ResetPasswordDto, @Req() request: Request) {
    return this.authService.resetPassword(dto, getRequestContext(request));
  }
}
