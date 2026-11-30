-- Permission keys that no endpoint ever checked: they showed in the role
-- editor and were granted to roles, but changed nothing. There are no lead or
-- user delete endpoints; roles are read with role.read and changed with
-- role.manage; organization settings use settings.manage and billing.manage.
-- Deleting the Permission rows removes them from every role (RolePermission
-- cascades).
DELETE FROM "Permission"
WHERE "key" IN (
  'lead.delete',
  'user.delete',
  'role.create',
  'role.update',
  'role.delete',
  'tenant.manage'
);
