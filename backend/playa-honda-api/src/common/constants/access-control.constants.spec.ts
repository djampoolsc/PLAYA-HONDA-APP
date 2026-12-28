import {
  ALL_PERMISSION_CODES,
  PERMISSION_SEEDS,
  ROLE_PERMISSION_SEEDS,
  ROLE_SEEDS,
} from './access-control.constants.js';

describe('datos iniciales de roles y permisos', () => {
  it('no repite códigos de permiso', () => {
    expect(new Set(ALL_PERMISSION_CODES).size).toBe(ALL_PERMISSION_CODES.length);
  });

  it('cada rol tiene un permiso asignado que existe', () => {
    const roleCodes = ROLE_SEEDS.map((role) => role.code);
    expect(new Set(roleCodes).size).toBe(ROLE_SEEDS.length);

    for (const roleCode of roleCodes) {
      const assigned = ROLE_PERMISSION_SEEDS[roleCode];
      expect(assigned).toBeDefined();
      if (assigned === '*') {
        continue;
      }
      for (const permissionCode of assigned) {
        expect(ALL_PERMISSION_CODES).toContain(permissionCode);
      }
    }
  });

  it('cada permiso declara módulo y acción', () => {
    for (const permission of PERMISSION_SEEDS) {
      expect(permission.module.length).toBeGreaterThan(0);
      expect(permission.action.length).toBeGreaterThan(0);
    }
  });
});
