export interface AccessTokenPayload {
  /** id del usuario. */
  sub: number;
  /** id de la sesión (fila de sessions). */
  sid: string;
  /** Código del rol al emitir el token. El guard vuelve a leer el rol actual. */
  role: string;
  type: 'access';
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}
