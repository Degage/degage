export function CarThumbnail({ pcId, name }: { pcId: number; name: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/car-sharing/cars/${pcId}/picture`}
      alt={name}
      className="h-[72px] w-24 shrink-0 rounded-xl bg-stone-100 object-cover"
      loading="lazy"
    />
  );
}
