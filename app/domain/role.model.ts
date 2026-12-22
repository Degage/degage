import * as z from 'zod';

import { permissionSchema } from './permission.model';

export enum RoleCode {
  ADMINISTRATOR = 'administrator',
  VOLUNTEER = 'volunteer',
  INFOSESSION_HOST = 'infosession-host',
}

export const roleRefSchema = z.object({
  id: z.uuid(),
  name: z.string().optional(),
  code: z.string().optional(),
});

export type RoleRef = z.infer<typeof roleRefSchema>;

export const roleSchema = z.object({
  id: z.uuid().nullable(),
  code: z.string().min(1).max(64),
  name: z.string().min(1).max(100),
  description: z.string().max(500).default(''),
  system: z.boolean().default(false),
  permissions: z.array(permissionSchema).default([]),
  createdAt: z.date().nullable().default(null),
  updatedAt: z.date().nullable().default(null),
});

export type Role = z.infer<typeof roleSchema>;

export const roleCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).default(''),
  permissions: z.array(permissionSchema).default([]),
});

export type RoleCreate = z.infer<typeof roleCreateSchema>;

export const roleUpdateSchema = roleSchema
  .pick({
    id: true,
    name: true,
    description: true,
    permissions: true,
  })
  .extend({
    id: z.uuid(),
    name: z.string().trim().min(1).max(100),
    description: z.string().trim().max(500).default(''),
  });

export type RoleUpdate = z.infer<typeof roleUpdateSchema>;
