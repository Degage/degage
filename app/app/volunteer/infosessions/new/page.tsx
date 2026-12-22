'use client';

import { InfosessionEditor } from '@/app/infosessions/components/infosession-editor';

import { VolunteerInfosessionsGate } from '../infosessions-gate';

export default function NewVolunteerInfosessionPage() {
  return (
    <VolunteerInfosessionsGate>
      {(isAdmin) => <InfosessionEditor id={null} basePath="/app/volunteer/infosessions" isAdmin={isAdmin} />}
    </VolunteerInfosessionsGate>
  );
}
