import { describe, expect, it } from 'vitest';

import { parseCalendarCars } from '@/play-connector/parsers/calendar-cars.parser';

const calendarCarsHtml = `
<div id="resultsTable">
  <div class="row" id="rij">
    <div class="col-md-1 col-sm-2">
      <a role="button" data-toggle="collapse" href="#collapseExample-2670">Passata</a>
      <a style="display: none">{"lat": 51.04,"lng": 3.66}</a>
      <a style="display: none"></a>
      <a style="display: none">/cars/view?id=2670</a>
      <a style="display: none">/api/cars/thumbnails/2670</a>
      <a style="display: none">Volkswagen Passat</a>
      <a style="display: none">CAR</a>
    </div>
    <div class="col-md-1 col-sm-1">0.0 km</div>
    <div class="col-md-4 col-sm-3">
      <span class="label label-car-category">A</span>
      <span class="label label-availability">Personenwagen</span>
      <span class="label label-gps">5 zetels</span>
      <span class="label label-gps">5 deuren</span>
      <span class="label label-gps">2018</span>
      <span class="label label-gps">Diesel</span>
      <span class="label label-gps">gps</span>
    </div>
    <div class="col-md-2">Secret street 1, 9000 Gent</div>
  </div>
  <div class="row" id="rij">
    <div class="col-md-1 col-sm-2">
      <a role="button" data-toggle="collapse" href="#collapseExample-9001">CargoBike</a>
      <a style="display: none">/cars/view?id=9001</a>
      <a style="display: none">Bakfiets</a>
      <a style="display: none">BICYCLE</a>
    </div>
    <div class="col-md-1 col-sm-1">0.2 km</div>
  </div>
  <div class="row" id="rij">
    <div class="col-md-1 col-sm-2">
      <a role="button" data-toggle="collapse" href="#collapseExample-3493">2BAB</a>
      <a style="display: none">/cars/view?id=3493</a>
      <a style="display: none">/api/cars/thumbnails/3493</a>
      <a style="display: none">Opel Astra</a>
      <a style="display: none">CAR</a>
    </div>
    <div class="col-md-1 col-sm-1">5,0 km</div>
  </div>
</div>
`;

describe('parseCalendarCars', () => {
  it('parses cars in Degapp order, skips bicycles, and omits street addresses', () => {
    const cars = parseCalendarCars(calendarCarsHtml);

    expect(cars).toEqual([
      {
        pcId: 2670,
        name: 'Passata',
        distanceKm: 0,
        brandModel: 'Volkswagen Passat',
        category: 'A',
        vehicleKind: 'Personenwagen',
        seats: 5,
        doors: 5,
        year: 2018,
        fuel: 'Diesel',
        features: ['gps'],
      },
      {
        pcId: 3493,
        name: '2BAB',
        distanceKm: 5,
        brandModel: 'Opel Astra',
        category: null,
        vehicleKind: null,
        seats: null,
        doors: null,
        year: null,
        fuel: null,
        features: [],
      },
    ]);
    expect(JSON.stringify(cars)).not.toContain('Secret street');
  });

  it('rejects a partial fleet when a car row is unreadable', () => {
    expect(() => parseCalendarCars(calendarCarsHtml.replace('5,0 km', 'unknown'))).toThrow();
  });

  it('distinguishes an empty results page from unexpected HTML', () => {
    expect(parseCalendarCars('<p id="pagination" name="0,0"></p>')).toEqual([]);
    expect(() => parseCalendarCars('<div>Service unavailable</div>')).toThrow();
  });
});
