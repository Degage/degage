'use client';

import { useParams } from 'next/navigation';

import { InfosessionStaffDetail } from '@/app/infosessions/components/infosession-staff-detail';

import { VolunteerInfosessionsGate } from '../infosessions-gate';

export default function VolunteerInfosessionDetailPage() {
  const params = useParams<{ id: string }>();
  return (
    <VolunteerInfosessionsGate>
      {(isAdmin) => <InfosessionStaffDetail id={params.id} basePath="/app/volunteer/infosessions" isAdmin={isAdmin} adminLinks={false} />}
    </VolunteerInfosessionsGate>
  );
}
