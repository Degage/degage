'use client';

import { useParams } from 'next/navigation';

import { InfosessionEditor } from '@/app/infosessions/components/infosession-editor';

import { VolunteerInfosessionsGate } from '../../infosessions-gate';

export default function EditVolunteerInfosessionPage() {
  const params = useParams<{ id: string }>();
  return (
    <VolunteerInfosessionsGate>
      {(isAdmin) => <InfosessionEditor id={params.id} basePath="/app/volunteer/infosessions" isAdmin={isAdmin} />}
    </VolunteerInfosessionsGate>
  );
}
