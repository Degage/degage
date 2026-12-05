import { describe, expect, it } from 'vitest';

import { parseCarPrefs } from '@/play-connector/parsers/car-prefs.parser';

const carPrefsHtml = `
<form action="/carprefs" method="POST">
  <table>
    <tr>
      <td>2BAB</td>
      <td><input type="checkbox" value="true" name="included[3493]" checked=""></td>
    </tr>
    <tr>
      <td>Aaron</td>
      <td><input type="checkbox" value="true" name="included[1767]"></td>
    </tr>
    <tr>
      <td>Passata</td>
      <td><input type="checkbox" value="true" name="included[2670]" checked></td>
    </tr>
  </table>
</form>
`;

describe('parseCarPrefs', () => {
  it('returns pcIds of checked favourite cars only', () => {
    expect(parseCarPrefs(carPrefsHtml)).toEqual([3493, 2670]);
  });

  it('returns an empty list when no cars are checked', () => {
    expect(parseCarPrefs('<form><input type="checkbox" name="included[1]"></form>')).toEqual([]);
  });
});
