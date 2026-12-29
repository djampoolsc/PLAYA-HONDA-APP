import { useCallback, useEffect, useState, type FormEvent } from 'react';

import {
  Badge,
  ErrorBanner,
  Loading,
  Modal,
  Notice,
  PageHeader,
  errorText,
} from '../components/ui';
import { useConfirm } from '../components/ConfirmProvider';
import { apiRequest } from '../lib/api';
import { useAuth } from '../lib/auth';
import type { PermissionItem, RoleItem } from '../lib/types';

interface RoleFormState {
  code: string;
  name: string;
  description: string;
  permissionCodes: string[];
}

const EMPTY_FORM: RoleFormState = { code: '', name: '', description: '', permissionCodes: [] };

function groupPermissions(permissions: PermissionItem[]): Array<{ module: string; items: PermissionItem[] }> {
  const map = new Map<string, PermissionItem[]>();
  for (const permission of permissions) {
    const list = map.get(permission.module) ?? [];
    list.push(permission);
    map.set(permission.module, list);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([module, items]) => ({ module, items }));
}

export default function Roles() {
  const confirm = useConfirm();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('roles.manage');

  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [editing, setEditing] = useState<RoleItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<RoleFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const rolesResult = await apiRequest<RoleItem[]>('/roles');
        if (active) setRoles(rolesResult);
        if (canManage) {
          try {
            const permissionsResult = await apiRequest<PermissionItem[]>('/permissions');
            if (active) setPermissions(permissionsResult);
          } catch {
            if (active) setPermissions([]);
          }
        }
      } catch (err) {
        if (active) setError(errorText(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [canManage, reloadKey]);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditing(null);
    setCreating(true);
  };

  const openEdit = (role: RoleItem) => {
    setForm({
      code: role.code,
      name: role.name,
      description: role.description ?? '',
      permissionCodes: [...role.permissions],
    });
    setFormError(null);
    setCreating(false);
    setEditing(role);
  };

  const closeModal = () => {
    setCreating(false);
    setEditing(null);
    setFormError(null);
  };

  const togglePermission = (code: string) => {
    setForm((current) => ({
      ...current,
      permissionCodes: current.permissionCodes.includes(code)
        ? current.permissionCodes.filter((item) => item !== code)
        : [...current.permissionCodes, code],
    }));
  };

  const toggleModule = (items: PermissionItem[], selectAll: boolean) => {
    const codes = items.map((item) => item.code);
    setForm((current) => ({
      ...current,
      permissionCodes: selectAll
        ? [...new Set([...current.permissionCodes, ...codes])]
        : current.permissionCodes.filter((code) => !codes.includes(code)),
    }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      if (creating) {
        const body: Record<string, unknown> = {
          code: form.code.trim().toUpperCase(),
          name: form.name.trim(),
          permissionCodes: form.permissionCodes,
        };
        if (form.description.trim()) body.description = form.description.trim();
        await apiRequest<RoleItem>('/roles', { method: 'POST', body });
        setNotice('Rol creado correctamente.');
      } else if (editing) {
        await apiRequest<RoleItem>(`/roles/${editing.id}`, {
          method: 'PATCH',
          body: { name: form.name.trim(), description: form.description.trim() || null },
        });
        await apiRequest(`/roles/${editing.id}/permissions`, {
          method: 'PUT',
          body: { permissionCodes: form.permissionCodes },
        });
        setNotice(`Rol ${form.name.trim()} actualizado correctamente.`);
      }
      closeModal();
      reload();
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const removeRole = async (role: RoleItem) => {
    if (
      !(await confirm({
        title: 'Eliminar rol',
        message: `¿Eliminar el rol ${role.name} (${role.code})?`,
        confirmLabel: 'Eliminar',
        danger: true,
      }))
    ) {
      return;
    }
    setNotice(null);
    setError(null);
    try {
      await apiRequest(`/roles/${role.id}`, { method: 'DELETE' });
      setNotice(`Rol ${role.name} eliminado.`);
      reload();
    } catch (err) {
      setError(errorText(err));
    }
  };

  const grouped = groupPermissions(permissions);
  const modalOpen = creating || editing !== null;

  return (
    <div className="page">
      <PageHeader
        title="Roles y permisos"
        subtitle="Define qué puede hacer cada tipo de usuario en la app móvil y en este panel."
        actions={
          canManage ? (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              + Nuevo rol
            </button>
          ) : null
        }
      />

      {notice ? <Notice onClose={() => setNotice(null)}>{notice}</Notice> : null}
      {error ? <ErrorBanner message={error} onRetry={reload} /> : null}

      {loading ? (
        <Loading label="Cargando roles…" />
      ) : (
        <div className="roles-grid">
          {roles.map((role) => (
            <article className="card role-card" key={role.id}>
              <div className="role-card-head">
                <div>
                  <h2>{role.name}</h2>
                  <span className="mono small muted">{role.code}</span>
                </div>
                <div className="badge-row">
                  {role.isSystem ? <Badge tone="neutral">Sistema</Badge> : <Badge tone="info">Personalizado</Badge>}
                  <Badge tone="navy">{role.permissions.length} permisos</Badge>
                </div>
              </div>
              {role.description ? <p className="muted">{role.description}</p> : null}
              <div className="perm-chips">
                {role.permissions.length > 0 ? (
                  role.permissions.map((code) => (
                    <span className="perm-chip" key={code}>
                      {code}
                    </span>
                  ))
                ) : (
                  <span className="muted small">Sin permisos asignados.</span>
                )}
              </div>
              {canManage ? (
                <div className="form-actions">
                  <button type="button" className="btn btn-sm btn-outline" onClick={() => openEdit(role)}>
                    Editar
                  </button>
                  {!role.isSystem ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-danger-ghost"
                      onClick={() => void removeRole(role)}
                    >
                      Eliminar
                    </button>
                  ) : null}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      {modalOpen ? (
        <Modal
          title={creating ? 'Nuevo rol' : `Editar rol · ${editing?.code ?? ''}`}
          subtitle={
            canManage
              ? 'Los permisos controlan el acceso a cada módulo y acción.'
              : 'Solo lectura.'
          }
          onClose={closeModal}
          size="lg"
        >
          <form className="form-grid" onSubmit={handleSubmit}>
            {formError ? (
              <div className="field-full">
                <ErrorBanner message={formError} />
              </div>
            ) : null}

            {creating ? (
              <label className="field">
                <span>Código *</span>
                <input
                  className="input"
                  value={form.code}
                  onChange={(event) => setForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))}
                  placeholder="SUPERVISOR"
                  pattern="[A-Z][A-Z0-9_]{2,29}"
                  maxLength={30}
                  required
                />
                <small className="field-hint">Mayúsculas, números y guion bajo. No se puede cambiar luego.</small>
              </label>
            ) : null}

            <label className="field">
              <span>Nombre *</span>
              <input
                className="input"
                value={form.name}
                maxLength={80}
                minLength={2}
                required
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              />
            </label>

            <label className="field field-full">
              <span>Descripción</span>
              <input
                className="input"
                value={form.description}
                maxLength={255}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              />
            </label>

            {grouped.length > 0 ? (
              <div className="field field-full">
                <span>Permisos</span>
                <div className="perm-groups">
                  {grouped.map(({ module, items }) => {
                    const allSelected = items.every((item) => form.permissionCodes.includes(item.code));
                    return (
                      <fieldset className="perm-group" key={module}>
                        <legend>
                          <label className="checkbox-field">
                            <input
                              type="checkbox"
                              checked={allSelected}
                              onChange={(event) => toggleModule(items, event.target.checked)}
                            />
                            <strong>{module}</strong>
                          </label>
                        </legend>
                        {items.map((permission) => (
                          <label className="checkbox-field perm-option" key={permission.code}>
                            <input
                              type="checkbox"
                              checked={form.permissionCodes.includes(permission.code)}
                              onChange={() => togglePermission(permission.code)}
                            />
                            <span>
                              <strong>{permission.code}</strong>
                              {permission.description ? (
                                <small>{permission.description}</small>
                              ) : null}
                            </span>
                          </label>
                        ))}
                      </fieldset>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="muted field-full">
                Los permisos disponibles solo los puede consultar el superadministrador.
              </p>
            )}

            <div className="form-actions field-full">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Guardando…' : creating ? 'Crear rol' : 'Guardar cambios'}
              </button>
              <button type="button" className="btn btn-outline" onClick={closeModal}>
                Cancelar
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
