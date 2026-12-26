'use client';
import { capture } from '@/app/lib/posthog';
import { analyticsSimulationStepEvent } from '@/domain/analytics-event.model';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { FaqByTags } from '@/app/components/documentation/faq-by-tags';
import { InlineCopy } from '@/app/components/inline-copy';
import { calendarDateToday } from '@/domain/calendar-date';
import { apiPost } from '@/app/lib/api-client';
import { Popover, PopoverContent, PopoverTrigger } from '@/app/components/ui/popover';
import { SearchableSelect } from '@/app/components/ui/searchable-select';
import { NUMBERED_STEP_TOTAL, SIMULATION_FAQ_TAGS, SIM_FAQ_PANEL } from './simulation-public.constants';
import { CAR_TYPE_OTHER, getSimulationCarInfoFieldErrors, isSimulationCarInfoComplete } from './simulation-car-info-validation';
import { simulationLoadingVehicleName } from './simulation-loading-title';
import { useStepChangeReset } from './use-step-change-reset';
import styles from './simulation.module.css';
import { CarSilhouette } from './components/car-silhouette';

const STEP_SITUATION = 1;
const STEP_CAR_INFO = 2;
const STEP_LOADING = 3;

type CarChoice = 'existing' | 'newCar';

/** Visual max duration for the public loading bar (seconds); navigation happens as soon as the API responds. */
const SIMULATION_LOADING_BAR_SECONDS = 60;

const TOWN_SEARCH_PASS_THROUGH_KEYS = ['hasActiveMembers', 'municipality', 'highDemand'] as const;

export default function SimulationPage() {
  const router = useRouter();
  const t = useTranslations('simulationPublic');
  const tWizard = useTranslations('simulation.wizard');
  const tShared = useTranslations('common');
  const [screen, setScreen] = useState(1);
  const [carChoice, setCarChoice] = useState<CarChoice | null>(null);

  const [townId, setTownId] = useState('');
  const [townLabel, setTownLabel] = useState('');
  const [townHighDemand, setTownHighDemand] = useState(false);
  const [brandId, setBrandId] = useState('');
  const [brandLabel, setBrandLabel] = useState('');
  const [fuelTypeId, setFuelTypeId] = useState('');
  const [fuelTypeName, setFuelTypeName] = useState('');
  const [carTypeId, setCarTypeId] = useState('');
  const [carTypeName, setCarTypeName] = useState('');
  const [carTypeOther, setCarTypeOther] = useState('');
  const [seats, setSeats] = useState('5');
  const [isVan, setIsVan] = useState(false);
  const [mileage, setMileage] = useState('');
  const [firstRegisteredAt, setFirstRegisteredAt] = useState('');
  const [ownerKmPerYear, setOwnerKmPerYear] = useState('');
  const [purchaseAmountInclVat, setPurchaseAmountInclVat] = useState('');
  const [isCommercialVehicle, setIsCommercialVehicle] = useState(false);
  const [isNewCar, setIsNewCar] = useState(false);

  const [fuelTypes, setFuelTypes] = useState<{ id: string; name: string }[]>([]);
  const [fuelTypesLoading, setFuelTypesLoading] = useState(true);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const [loadingAttempt, setLoadingAttempt] = useState(0);
  const simulationRequestInFlight = useRef(false);
  const carInfoStepRef = useRef<HTMLDivElement>(null);
  const [carInfoSubmitAttempted, setCarInfoSubmitAttempted] = useState(false);
  const stepHeadingRef = useStepChangeReset(screen);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch('/api/fuel-types?isActive=true');
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          setFuelTypes((data.records ?? []).map((r: { id: string; name: string }) => ({ id: r.id, name: r.name })));
        }
      } finally {
        if (!cancelled) setFuelTypesLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function setIsNewCarChecked(checked: boolean) {
    setIsNewCar(checked);
    if (checked) {
      setMileage('');
      setFirstRegisteredAt(calendarDateToday());
    }
  }

  const parsedOwnerKmPerYear = useMemo(() => {
    const n = ownerKmPerYear.trim() ? parseInt(ownerKmPerYear.trim(), 10) : NaN;
    return Number.isInteger(n) && n > 0 ? n : null;
  }, [ownerKmPerYear]);

  const carTypeQueryParams = useMemo(
    () => (brandId && fuelTypeId ? { brandId, fuelTypeId, isActive: 'true' } : undefined),
    [brandId, fuelTypeId],
  );

  const carInfoValues = useMemo(
    () => ({
      isCommercialVehicle,
      townId,
      brandId,
      fuelTypeId,
      carTypeId,
      carTypeOther,
      seats,
      carChoice,
      isNewCar,
      mileage,
      firstRegisteredAt,
      ownerKmPerYear,
      purchaseAmountInclVat,
    }),
    [
      isCommercialVehicle,
      townId,
      brandId,
      fuelTypeId,
      carTypeId,
      carTypeOther,
      seats,
      carChoice,
      isNewCar,
      mileage,
      firstRegisteredAt,
      ownerKmPerYear,
      purchaseAmountInclVat,
    ],
  );

  const isCarInfoValid = useMemo(() => isSimulationCarInfoComplete(carInfoValues), [carInfoValues]);
  const carInfoFieldErrors = useMemo(
    () => (carInfoSubmitAttempted ? getSimulationCarInfoFieldErrors(carInfoValues) : {}),
    [carInfoSubmitAttempted, carInfoValues],
  );

  const firstRegistrationFieldError =
    carInfoFieldErrors.firstRegisteredAt === 'future'
      ? t('wageninfo.errorFirstRegistrationFuture')
      : carInfoFieldErrors.firstRegisteredAt === 'invalid'
        ? t('wageninfo.errorFirstRegistrationInvalid')
        : carInfoFieldErrors.firstRegisteredAt === 'required'
          ? t('wageninfo.errorFirstRegistrationRequired')
          : null;

  useEffect(() => {
    if (screen !== STEP_LOADING || simulationRequestInFlight.current) return;

    const isPurchased = carChoice === 'newCar';
    const isNewCarValue = isPurchased && isNewCar;
    const seatsNum = parseInt(seats.trim(), 10) || 1;
    const firstRegisteredAtValue = isNewCarValue ? calendarDateToday() : firstRegisteredAt.trim() || calendarDateToday();
    const mileageNum = isNewCarValue ? 0 : parseInt(mileage.trim(), 10) || 0;
    const ownerKmNum = parsedOwnerKmPerYear ?? 0;

    const body = {
      town: { id: townId, name: townLabel },
      brand: { id: brandId, name: brandLabel },
      fuelType: { id: fuelTypeId, name: fuelTypeName },
      carType: carTypeId && carTypeId !== CAR_TYPE_OTHER ? { id: carTypeId, name: carTypeName } : null,
      carTypeOther: carTypeId === CAR_TYPE_OTHER ? carTypeOther.trim() || null : null,
      mileage: mileageNum,
      ownerKmPerYear: ownerKmNum,
      seats: seatsNum,
      firstRegisteredAt: firstRegisteredAtValue,
      isVan: isVan,
      isPurchased,
      isNewCar: isNewCarValue,
      purchasePrice:
        isPurchased && purchaseAmountInclVat.trim()
          ? (() => {
              const n = parseFloat(purchaseAmountInclVat.replace(/,/g, '.'));
              return Number.isFinite(n) && n > 0 ? n : null;
            })()
          : null,
    };

    simulationRequestInFlight.current = true;
    setSimulationError(null);

    apiPost('/api/simulations', body)
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err?.errors?.[0]?.message ?? `Request failed (${res.status})`);
        }
        return res.json();
      })
      .then((data) => {
        simulationRequestInFlight.current = false;
        if (typeof data.id !== 'string') {
          throw new Error('Simulation was not saved');
        }
        router.push(`/app/simulation/${data.id}`);
      })
      .catch((err: Error) => {
        simulationRequestInFlight.current = false;
        setSimulationError(err.message ?? 'An error occurred');
      });
  }, [
    screen,
    loadingAttempt,
    carChoice,
    isNewCar,
    townId,
    townLabel,
    brandId,
    brandLabel,
    fuelTypeId,
    fuelTypeName,
    carTypeId,
    carTypeName,
    carTypeOther,
    seats,
    isVan,
    mileage,
    firstRegisteredAt,
    parsedOwnerKmPerYear,
    purchaseAmountInclVat,
    router,
  ]);

  const loadingVehicleName = simulationLoadingVehicleName({
    brandLabel,
    carTypeName,
    isOtherCarType: carTypeId === CAR_TYPE_OTHER,
  });

  const goNext = () => {
    capture(analyticsSimulationStepEvent(screen), { result_code: null });
    setScreen((s) => Math.min(s + 1, STEP_LOADING));
  };
  const submitCarInfo = () => {
    if (isCarInfoValid) {
      goNext();
      return;
    }
    setCarInfoSubmitAttempted(true);
    requestAnimationFrame(() => {
      carInfoStepRef.current?.querySelector(`.${styles.fieldError}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };
  const goPrev = () => setScreen((s) => Math.max(s - 1, STEP_SITUATION));

  return (
    <div className={styles.root}>
      {screen === STEP_SITUATION && (
        <div className={styles.page}>
          <h1 ref={stepHeadingRef} tabIndex={-1} className={styles.title}>
            {t('situatie.title')}
          </h1>
          <p className={`${styles.body} ${styles.bodyAfterTitle}`}>
            <InlineCopy>{t('situatie.body')}</InlineCopy>
          </p>
          <div className={styles.tileGrid}>
            {[
              {
                id: 'existing' as CarChoice,
                titleKey: 'situatie.tileHeeftTitle' as const,
                descKey: 'situatie.tileHeeftDesc' as const,
              },
              {
                id: 'newCar' as CarChoice,
                titleKey: 'situatie.tileKooptTitle' as const,
                descKey: 'situatie.tileKooptDesc' as const,
              },
            ].map((tile) => {
              const selected = carChoice === tile.id;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => setCarChoice(tile.id)}
                  className={`${styles.tile} ${selected ? styles.tileSelected : ''}`}
                  aria-pressed={selected}
                >
                  <div className={`${styles.tileRadio} ${selected ? styles.tileRadioSelected : ''}`} aria-hidden>
                    {selected && '✓'}
                  </div>
                  <CarSilhouette variant={tile.id} className={styles.tileIcon} />
                  <div className={styles.tileTitle}>{t(tile.titleKey)}</div>
                  <div className={styles.tileDesc}>{t(tile.descKey)}</div>
                </button>
              );
            })}
          </div>
          {carChoice === 'newCar' && (
            <div className={styles.infoBanner}>
              <p className={styles.infoBannerText}>
                <InlineCopy>{t('situatie.kooptBanner')}</InlineCopy>
              </p>
            </div>
          )}
          <div className={styles.buttonRow}>
            <button
              type="button"
              onClick={goNext}
              disabled={!carChoice}
              aria-describedby={!carChoice ? 'sim-choose-first' : undefined}
              className={`${styles.btn} ${styles.btnPrimary}`}
            >
              {t('situatie.startCta')}
            </button>
            {!carChoice ? (
              <p id="sim-choose-first" className={styles.disabledHint}>
                {t('situatie.chooseFirst')}
              </p>
            ) : null}
          </div>

          <section className={`ui-band ${styles.koopgidsSection}`} aria-label={t('situatie.koopgidsEyebrow')}>
            <h2 className={styles.koopgidsTitle}>{t('situatie.koopgidsTitle')}</h2>
            <p className={`${styles.body} ${styles.koopgidsBody}`}>
              <InlineCopy>{t('situatie.koopgidsBody')}</InlineCopy>
            </p>

            <div className={`${styles.koopgidsCard} ${styles.koopgidsGroupRequired}`}>
              <div className={styles.koopgidsCardTitleKnockout}>{t('situatie.koopgidsKnockoutTitle')}</div>
              {(
                [
                  'situatie.koopgidsKnockout1',
                  'situatie.koopgidsKnockout2',
                  'situatie.koopgidsKnockout3',
                  'situatie.koopgidsKnockout4',
                ] as const
              ).map((key) => (
                <div key={key} className={styles.koopgidsCriterionRow}>
                  <span className={styles.koopgidsIconKnockout} aria-hidden />
                  <span className={styles.koopgidsCriterionText}>
                    <InlineCopy>{t(key)}</InlineCopy>
                  </span>
                </div>
              ))}
            </div>

            <div className={`${styles.koopgidsCard} ${styles.koopgidsGroupIdeal}`}>
              <div className={styles.koopgidsCardTitleIdeal}>{t('situatie.koopgidsIdealTitle')}</div>
              {(['situatie.koopgidsIdeal1', 'situatie.koopgidsIdeal2', 'situatie.koopgidsIdeal3'] as const).map((key) => (
                <div key={key} className={styles.koopgidsCriterionRow}>
                  <span className={styles.koopgidsIconIdeal} aria-hidden>
                    ✓
                  </span>
                  <span className={styles.koopgidsCriterionText}>
                    <InlineCopy>{t(key)}</InlineCopy>
                  </span>
                </div>
              ))}
            </div>

            <div className={`${styles.infoBanner} ${styles.marginBottom0}`}>
              <p className={styles.infoBannerText}>
                <strong>{t('situatie.koopgidsTipLead')}</strong> <InlineCopy>{t('situatie.koopgidsTipBody')}</InlineCopy>
              </p>
            </div>
          </section>

          <div className={styles.marginTop32}>
            <FaqByTags tags={SIMULATION_FAQ_TAGS.opening} heading={t('faqCollapsedTitle')} classNames={SIM_FAQ_PANEL} />
          </div>
        </div>
      )}

      {screen === STEP_CAR_INFO && (
        <div ref={carInfoStepRef} className={styles.page}>
          <button type="button" onClick={goPrev} className={`${styles.btn} ${styles.btnSecondary} ${styles.backBtnTop}`}>
            {t('back')}
          </button>
          <p className={styles.eyebrow}>{t('stepOf', { current: 1, total: NUMBERED_STEP_TOTAL })}</p>
          <h1 ref={stepHeadingRef} tabIndex={-1} className={styles.title}>
            {t('wageninfo.title')}
          </h1>
          <p className={`${styles.body} ${styles.bodyAfterTitle}`}>
            <InlineCopy>{t('wageninfo.body')}</InlineCopy>
            {process.env.NEXT_PUBLIC_PRIVACY_POLICY_URL && (
              <>
                {' '}
                <a href={process.env.NEXT_PUBLIC_PRIVACY_POLICY_URL} target="_blank" rel="noopener noreferrer" className={styles.privacyLink}>
                  {t('wageninfo.privacyPolicyLink')}
                </a>
              </>
            )}
          </p>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>{t('wageninfo.bedrijfswagenLabel')}</label>
            <p className={styles.fieldHint}>
              <InlineCopy>{t('wageninfo.bedrijfswagenHint')}</InlineCopy>
            </p>
            <div className={styles.toggleRow}>
              <button
                type="button"
                onClick={() => setIsCommercialVehicle(!isCommercialVehicle)}
                className={`${styles.toggleTrack} ${isCommercialVehicle ? styles.toggleTrackOn : styles.toggleTrackOff}`}
                aria-pressed={isCommercialVehicle}
              >
                <span className={`${styles.toggleThumb} ${isCommercialVehicle ? styles.toggleThumbOn : styles.toggleThumbOff}`} />
              </button>
              <span className={styles.captionInline}>{isCommercialVehicle ? tShared('yes') : tShared('no')}</span>
            </div>
            {isCommercialVehicle && (
              <div className={`${styles.amberBanner} ${styles.amberBannerSpaced}`} role="alert">
                <p className={styles.amberBannerText}>
                  <InlineCopy>{t('wageninfo.bedrijfswagenWarning')}</InlineCopy>
                </p>
              </div>
            )}
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>{t('wageninfo.gemeenteLabel')}</label>
            <p className={styles.fieldHint}>
              <InlineCopy>{t('wageninfo.gemeenteHint')}</InlineCopy>
            </p>
            <SearchableSelect
              unstyledTrigger
              triggerClassName={styles.searchDropdownTrigger}
              value={townId}
              selectedLabel={townLabel || undefined}
              onValueChange={(id, opt) => {
                setTownId(id);
                setTownLabel(opt.name);
                setTownHighDemand(opt.highDemand === true);
              }}
              apiPath="towns"
              labelKey="displayLabel"
              passThroughKeys={TOWN_SEARCH_PASS_THROUGH_KEYS}
              placeholder={t('wageninfo.gemeentePlaceholder')}
            />
            {carInfoFieldErrors.townId ? <p className={styles.fieldError}>{t('wageninfo.errorTownRequired')}</p> : null}
            {townHighDemand && (
              <div className={`${styles.locationBadge} ${styles.locationBadgeGent}`}>
                <div className={`${styles.locationBadgeDot} ${styles.locationBadgeDotGent}`} />
                <span className={`${styles.locationBadgeText} ${styles.locationBadgeTextGent}`}>{t('wageninfo.badgeHighDemand')}</span>
              </div>
            )}
          </div>

          <div className={styles.formGridTwoCol}>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>{t('wageninfo.merkLabel')}</label>
              <SearchableSelect
                unstyledTrigger
                triggerClassName={styles.searchDropdownTrigger}
                value={brandId}
                selectedLabel={brandLabel || undefined}
                onValueChange={(id, opt) => {
                  setBrandId(id);
                  setBrandLabel(opt.name);
                  if (carTypeId) {
                    setCarTypeId('');
                    setCarTypeName('');
                    setCarTypeOther('');
                  }
                }}
                apiPath="car-brands"
                queryParams={{ isActive: 'true' }}
                placeholder={t('wageninfo.brandPlaceholder')}
              />
              {carInfoFieldErrors.brandId ? <p className={styles.fieldError}>{t('wageninfo.errorBrandRequired')}</p> : null}
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>{t('wageninfo.fuelTypeLabel')}</label>
              <select
                value={fuelTypeId}
                onChange={(e) => {
                  const v = e.target.value;
                  setFuelTypeId(v);
                  setFuelTypeName(fuelTypes.find((f) => f.id === v)?.name ?? '');
                  if (carTypeId) {
                    setCarTypeId('');
                    setCarTypeName('');
                    setCarTypeOther('');
                  }
                }}
                disabled={fuelTypesLoading}
                aria-invalid={Boolean(carInfoFieldErrors.fuelTypeId)}
                className={styles.select}
              >
                <option value="">{t('wageninfo.fuelTypePlaceholder')}</option>
                {fuelTypes
                  .filter((f) => f.id)
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
              </select>
              {carInfoFieldErrors.fuelTypeId ? <p className={styles.fieldError}>{t('wageninfo.errorFuelTypeRequired')}</p> : null}
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>{t('wageninfo.carTypeLabel')}</label>
            <SearchableSelect
              unstyledTrigger
              triggerClassName={styles.searchDropdownTrigger}
              value={carTypeId}
              selectedLabel={carTypeId === CAR_TYPE_OTHER ? tWizard('carDetails.carTypeOtherOption') : carTypeName || undefined}
              onValueChange={(id, opt) => {
                setCarTypeId(id);
                setCarTypeName(opt.name);
                if (id !== CAR_TYPE_OTHER) setCarTypeOther('');
              }}
              apiPath="car-types"
              queryParams={carTypeQueryParams}
              appendOptions={brandId && fuelTypeId ? [{ id: CAR_TYPE_OTHER, name: tWizard('carDetails.carTypeOtherOption') }] : []}
              placeholder={brandId && fuelTypeId ? t('wageninfo.carTypePlaceholder') : t('wageninfo.carTypePlaceholderFirst')}
              disabled={!brandId || !fuelTypeId}
            />
            {carInfoFieldErrors.carTypeId ? <p className={styles.fieldError}>{t('wageninfo.errorCarTypeRequired')}</p> : null}
          </div>
          {carTypeId === CAR_TYPE_OTHER && (
            <div className={styles.field}>
              <label className={styles.fieldLabel}>{t('wageninfo.carTypeOtherLabel')}</label>
              <input
                type="text"
                value={carTypeOther}
                onChange={(e) => setCarTypeOther(e.target.value)}
                placeholder={t('wageninfo.carTypeOtherPlaceholder')}
                className={styles.input}
                aria-invalid={Boolean(carInfoFieldErrors.carTypeOther)}
              />
              {carInfoFieldErrors.carTypeOther ? <p className={styles.fieldError}>{t('wageninfo.errorCarTypeOtherRequired')}</p> : null}
            </div>
          )}

          <div className={styles.formGridTwoCol}>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>{t('wageninfo.seatsLabel')}</label>
              <select
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
                className={styles.select}
                aria-invalid={Boolean(carInfoFieldErrors.seats)}
              >
                {Array.from({ length: 8 }, (_, i) => i + 2).map((n) => (
                  <option key={n} value={String(n)}>
                    {n}
                  </option>
                ))}
              </select>
              {carInfoFieldErrors.seats ? <p className={styles.fieldError}>{t('wageninfo.errorValidSeats')}</p> : null}
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>{t('wageninfo.isVanLabel')}</label>
              <div className={styles.toggleRow}>
                <button
                  type="button"
                  onClick={() => setIsVan(!isVan)}
                  className={`${styles.toggleTrack} ${isVan ? styles.toggleTrackOn : styles.toggleTrackOff}`}
                  aria-pressed={isVan}
                >
                  <span className={`${styles.toggleThumb} ${isVan ? styles.toggleThumbOn : styles.toggleThumbOff}`} />
                </button>
                <span className={styles.captionInline}>{isVan ? tShared('yes') : tShared('no')}</span>
              </div>
            </div>
          </div>

          {carChoice === 'newCar' && (
            <>
              <div className={styles.formGridTwoCol}>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>{tWizard('mileage.purchaseAmountInclVat')}</label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={purchaseAmountInclVat}
                    onChange={(e) => setPurchaseAmountInclVat(e.target.value)}
                    placeholder={tWizard('mileage.purchaseAmountPlaceholder')}
                    className={styles.input}
                    aria-invalid={Boolean(carInfoFieldErrors.purchaseAmountInclVat)}
                  />
                  {carInfoFieldErrors.purchaseAmountInclVat ? (
                    <p className={styles.fieldError}>{t('wageninfo.errorValidPurchaseAmount')}</p>
                  ) : null}
                </div>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>{t('wageninfo.isNewCarLabel')}</label>
                  <div className={styles.toggleRow}>
                    <button
                      type="button"
                      onClick={() => setIsNewCarChecked(!isNewCar)}
                      className={`${styles.toggleTrack} ${isNewCar ? styles.toggleTrackOn : styles.toggleTrackOff}`}
                      aria-pressed={isNewCar}
                    >
                      <span className={`${styles.toggleThumb} ${isNewCar ? styles.toggleThumbOn : styles.toggleThumbOff}`} />
                    </button>
                    <span className={styles.captionInline}>{isNewCar ? t('wageninfo.isNewCarYes') : t('wageninfo.isNewCarNo')}</span>
                  </div>
                </div>
              </div>
              {!isNewCar && (
                <div className={styles.formGridTwoCol}>
                  <div className={styles.field}>
                    <label className={styles.fieldLabel}>{t('wageninfo.mileageLabel')}</label>
                    <input
                      type="number"
                      min={0}
                      value={mileage}
                      onChange={(e) => setMileage(e.target.value)}
                      placeholder={t('wageninfo.mileagePlaceholder')}
                      className={styles.input}
                      aria-invalid={Boolean(carInfoFieldErrors.mileage)}
                    />
                    {carInfoFieldErrors.mileage ? <p className={styles.fieldError}>{t('wageninfo.errorValidMileage')}</p> : null}
                  </div>
                  <div className={styles.field}>
                    <div className={styles.fieldLabelRow}>
                      <label htmlFor="sim-first-registration-purchase" className={styles.fieldLabelInline}>
                        {t('wageninfo.firstRegistrationLabel')}
                      </label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <button type="button" className={styles.fieldHelpTrigger} aria-label={t('wageninfo.firstRegistrationHelpAria')}>
                            ?
                          </button>
                        </PopoverTrigger>
                        <PopoverContent align="start" side="top" className="max-w-[min(18rem,calc(100vw-2rem))] text-sm">
                          <p className="text-muted-foreground m-0 leading-relaxed">
                            <InlineCopy>{t('wageninfo.firstRegistrationHint')}</InlineCopy>
                          </p>
                        </PopoverContent>
                      </Popover>
                    </div>
                    <input
                      id="sim-first-registration-purchase"
                      type="date"
                      max={calendarDateToday()}
                      value={firstRegisteredAt}
                      onChange={(e) => setFirstRegisteredAt(e.target.value)}
                      className={styles.input}
                      aria-invalid={Boolean(firstRegistrationFieldError)}
                    />
                    {firstRegistrationFieldError ? <p className={styles.fieldError}>{firstRegistrationFieldError}</p> : null}
                  </div>
                </div>
              )}
            </>
          )}

          {carChoice === 'existing' && (
            <div className={styles.formGridTwoCol}>
              <div className={styles.field}>
                <label className={styles.fieldLabel}>{t('wageninfo.mileageLabel')}</label>
                <input
                  type="number"
                  min={0}
                  value={mileage}
                  onChange={(e) => setMileage(e.target.value)}
                  placeholder={t('wageninfo.mileagePlaceholder')}
                  className={styles.input}
                  aria-invalid={Boolean(carInfoFieldErrors.mileage)}
                />
                {carInfoFieldErrors.mileage ? <p className={styles.fieldError}>{t('wageninfo.errorValidMileage')}</p> : null}
              </div>
              <div className={styles.field}>
                <div className={styles.fieldLabelRow}>
                  <label htmlFor="sim-first-registration" className={styles.fieldLabelInline}>
                    {t('wageninfo.firstRegistrationLabel')}
                  </label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button type="button" className={styles.fieldHelpTrigger} aria-label={t('wageninfo.firstRegistrationHelpAria')}>
                        ?
                      </button>
                    </PopoverTrigger>
                    <PopoverContent align="start" side="top" className="max-w-[min(18rem,calc(100vw-2rem))] text-sm">
                      <p className="text-muted-foreground m-0 leading-relaxed">
                        <InlineCopy>{t('wageninfo.firstRegistrationHint')}</InlineCopy>
                      </p>
                    </PopoverContent>
                  </Popover>
                </div>
                <input
                  id="sim-first-registration"
                  type="date"
                  max={calendarDateToday()}
                  value={firstRegisteredAt}
                  onChange={(e) => setFirstRegisteredAt(e.target.value)}
                  className={styles.input}
                  aria-invalid={Boolean(firstRegistrationFieldError)}
                />
                {firstRegistrationFieldError ? <p className={styles.fieldError}>{firstRegistrationFieldError}</p> : null}
              </div>
            </div>
          )}

          <div className={styles.field}>
            <label className={styles.fieldLabel}>{t('wageninfo.ownerKmLabel')}</label>
            <input
              type="number"
              min={1}
              required
              value={ownerKmPerYear}
              onChange={(e) => setOwnerKmPerYear(e.target.value)}
              placeholder={t('wageninfo.ownerKmPlaceholder')}
              className={styles.input}
              aria-invalid={Boolean(carInfoFieldErrors.ownerKmPerYear)}
            />
            <p className={styles.fieldHint}>
              <InlineCopy>{t('wageninfo.ownerKmHint')}</InlineCopy>
            </p>
            {carInfoFieldErrors.ownerKmPerYear ? <p className={styles.fieldError}>{t('wageninfo.errorValidOwnerKmPerYear')}</p> : null}
          </div>

          <div className={styles.buttonRow}>
            <button type="button" onClick={goPrev} className={`${styles.btn} ${styles.btnSecondary}`}>
              {t('back')}
            </button>
            <button
              type="button"
              onClick={submitCarInfo}
              disabled={isCommercialVehicle || (carInfoSubmitAttempted && !isCarInfoValid)}
              className={`${styles.btn} ${styles.btnPrimary}`}
            >
              {t('wageninfo.submit')}
            </button>
          </div>

          <div className={`ui-section-rule ${styles.marginTop32} pt-10`}>
            <FaqByTags tags={SIMULATION_FAQ_TAGS.step1} heading={t('faqCollapsedTitle')} classNames={SIM_FAQ_PANEL} />
          </div>
        </div>
      )}

      {screen === STEP_LOADING && (
        <div className={styles.page}>
          {simulationError ? (
            <div className={`${styles.loadingCard} ${styles.loadingCardError}`}>
              <p className={`${styles.body} ${styles.marginBottom24}`}>{simulationError}</p>
              <div className={styles.loadingErrorActions}>
                <button
                  type="button"
                  onClick={() => {
                    setSimulationError(null);
                    setScreen(STEP_SITUATION);
                  }}
                  className={`${styles.btn} ${styles.btnSecondary}`}
                >
                  {tWizard('results.restart')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSimulationError(null);
                    simulationRequestInFlight.current = false;
                    setLoadingAttempt((a) => a + 1);
                  }}
                  className={`${styles.btn} ${styles.btnPrimary}`}
                >
                  {tWizard('loading.retry')}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className={styles.simLoadingSection} aria-busy="true">
                <h1 ref={stepHeadingRef} tabIndex={-1} className={styles.loadingHeaderTitle}>
                  {loadingVehicleName ? t('loading.headerTitleWithName', { name: loadingVehicleName }) : t('loading.headerTitle')}
                </h1>
                <div
                  className={styles.simLoadingBarTrack}
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={t('loading.progressAriaLabel')}
                >
                  <div
                    key={loadingAttempt}
                    className={styles.simLoadingBarFill}
                    style={{ animationDuration: `${SIMULATION_LOADING_BAR_SECONDS}s` }}
                  />
                </div>
              </div>
              <div className={styles.loadingCard}>
                {[
                  { icon: '1', labelKey: 'loading.checkingLocation' as const },
                  { icon: '2', labelKey: 'loading.checkingAgeKm' as const },
                  { icon: '3', labelKey: 'loading.checkingEcoscore' as const },
                  { icon: '4', labelKey: 'loading.checkingCostPerKm' as const },
                ].map((row) => (
                  <div key={row.labelKey} className={styles.loadingRow}>
                    <div className={`${styles.loadingCircle} ${styles.loadingCirclePending}`}>{row.icon}</div>
                    <div>
                      <div className={`${styles.body} ${styles.loadingRowLead}`}>{t(row.labelKey)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className={`ui-section-rule ${styles.marginTop32} pt-10`}>
            <FaqByTags tags={SIMULATION_FAQ_TAGS.step1} heading={t('faqCollapsedTitle')} classNames={SIM_FAQ_PANEL} />
          </div>
        </div>
      )}
    </div>
  );
}
