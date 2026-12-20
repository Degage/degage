import { District } from '@/domain/district.model';
import { Prisma } from '@/storage/client/client';

export const districtInclude = {
  hub: { select: { id: true, name: true } },
  antenna: { select: { id: true, name: true } },
} satisfies Prisma.DistrictInclude;

export type DistrictWithRelations = Prisma.DistrictGetPayload<{ include: typeof districtInclude }>;

export const dbDistrictToDomain = (district: DistrictWithRelations): District => ({
  id: district.id,
  pcId: district.pcId,
  name: district.name,
  description: district.description,
  email: district.email,
  hub: district.hub ? { id: district.hub.id, name: district.hub.name } : null,
  antenna: district.antenna ? { id: district.antenna.id, name: district.antenna.name } : null,
  createdAt: district.createdAt,
  updatedAt: district.updatedAt,
});

export const districtToDbCreate = (district: District): Prisma.DistrictCreateInput => ({
  pcId: district.pcId,
  name: district.name,
  description: district.description,
  email: district.email,
  hub: district.hub ? { connect: { id: district.hub.id } } : undefined,
  antenna: district.antenna ? { connect: { id: district.antenna.id } } : undefined,
});

export const districtToDbUpdate = (district: District): Prisma.DistrictUpdateInput => ({
  pcId: district.pcId,
  name: district.name,
  description: district.description,
  email: district.email,
  hub: district.hub ? { connect: { id: district.hub.id } } : { disconnect: true },
  antenna: district.antenna ? { connect: { id: district.antenna.id } } : { disconnect: true },
});
