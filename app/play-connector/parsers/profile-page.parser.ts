import * as cheerio from 'cheerio';

const PROFILE_NAME_PATTERN = /^([^,]+),\s*(.+)$/;
const RESIDENCE_ADDRESS_PATTERN = /^(.+?),\s*(\d{4})\s+(.+?)(?:\s+\([^)]+\))?\s*$/;
const HOUSE_NUMBER = String.raw`\d+[A-Za-z]?(?:[-/]\d+[A-Za-z]?)?`;
const STREET_AND_HOUSE_NUMBER_WITH_BOX_PATTERN = new RegExp(String.raw`^(.+)\s+(${HOUSE_NUMBER}\s+(?:bus|bte|boîte|box|bt)\.?\s+\S+)$`, 'i');
const STREET_AND_HOUSE_NUMBER_PATTERN = new RegExp(String.raw`^(.+)\s+(${HOUSE_NUMBER})$`);

export type PlayProfileName = {
  firstName: string;
  lastName: string;
};

export type PlayResidenceAddress = {
  street: string;
  houseNumber: string;
  zip: string;
  city: string;
};

export type PlayProfileBasicInfo = PlayProfileName &
  PlayResidenceAddress & {
    degageId: string;
    residenceAddress: string;
    mobilePhone: string;
  };

export const parsePlayProfileName = (raw: string): PlayProfileName | null => {
  const match = raw.trim().match(PROFILE_NAME_PATTERN);
  if (!match) {
    return null;
  }

  return {
    lastName: match[1].trim(),
    firstName: match[2].trim(),
  };
};

export const parsePlayResidenceAddress = (raw: string): PlayResidenceAddress | null => {
  const match = raw.trim().match(RESIDENCE_ADDRESS_PATTERN);
  if (!match) {
    return null;
  }

  const streetLine = match[1].trim();
  const streetAndNumber = streetLine.match(STREET_AND_HOUSE_NUMBER_WITH_BOX_PATTERN) ?? streetLine.match(STREET_AND_HOUSE_NUMBER_PATTERN);

  return {
    street: streetAndNumber ? streetAndNumber[1].trim() : streetLine,
    houseNumber: streetAndNumber ? streetAndNumber[2].trim() : '',
    zip: match[2].trim(),
    city: match[3].trim(),
  };
};

const normalizeDdText = (html: string): string =>
  cheerio
    .load(html)
    .root()
    .text()
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const buildDefinitionListMap = ($: cheerio.CheerioAPI): Map<string, string> => {
  const map = new Map<string, string>();

  $('dl').each((_, dl) => {
    $(dl)
      .find('dt')
      .each((__, dt) => {
        const label = $(dt).text().replace(/\s+/g, ' ').trim();
        const dd = $(dt).next('dd');
        if (!label || !dd.length) {
          return;
        }

        const telLink = dd.find('a[href^="tel:"]').first();
        const value = telLink.length ? telLink.text().replace(/\s+/g, ' ').trim() : normalizeDdText(dd.html() ?? '');

        map.set(label, value);
      });
  });

  return map;
};

const findPlayProfileName = ($: cheerio.CheerioAPI): PlayProfileName | null =>
  $('.panel-body h3')
    .toArray()
    .map((heading) => parsePlayProfileName($(heading).text()))
    .find((parsed): parsed is PlayProfileName => parsed !== null) ?? null;

export const parsePlayProfileNameFromHtml = (html: string): PlayProfileName | null => findPlayProfileName(cheerio.load(html));

export const parsePlayProfileUserId = (html: string) => {
  const $ = cheerio.load(html);
  const editLink = $('a[href^="/profile/edit?"]').first().attr('href');
  return /^\/profile\/edit\?userId=([1-9]\d*)$/.exec(editLink ?? '')?.[1] ?? null;
};

export const parsePlayProfileBasicInfo = (html: string): PlayProfileBasicInfo | null => {
  const $ = cheerio.load(html);

  const name = findPlayProfileName($);

  if (!name) {
    return null;
  }

  const fields = buildDefinitionListMap($);
  const degageId = fields.get('Dégage ID');
  const residenceAddress = fields.get('Verblijfsadres');
  const mobilePhone = fields.get('GSM');

  if (!degageId || !residenceAddress || !mobilePhone) {
    return null;
  }

  const parsedAddress = parsePlayResidenceAddress(residenceAddress);
  if (!parsedAddress) {
    return null;
  }

  return {
    firstName: name.firstName,
    lastName: name.lastName,
    degageId,
    residenceAddress,
    street: parsedAddress.street,
    houseNumber: parsedAddress.houseNumber,
    zip: parsedAddress.zip,
    city: parsedAddress.city,
    mobilePhone,
  };
};
