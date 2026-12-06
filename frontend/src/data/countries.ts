/**
 * Countries for the registration form: ISO 3166-1 codes, shown by their English names.
 * Names come from the browser's own region names (Intl.DisplayNames), so nothing is bundled twice
 * and the list is ready for Hindi and Marathi later. Uninhabited territories (Antarctica, Bouvet Island,
 * Heard & McDonald Islands, French Southern Territories, US Minor Outlying Islands, South Georgia) are left out.
 */
const CODES =
  'AF AX AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW BR IO BN BG BF BI CV KH CM CA KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT VA HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA SS ES LK SD SR SJ SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE GB US UY UZ VU VE VN VG VI WF EH YE ZM ZW'.split(
    ' '
  );

export const HOME_COUNTRY = 'India';

export function countryName(code: string, locale = 'en'): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** All country names, India first (most players) and the rest A to Z. */
export function countryNames(locale = 'en'): string[] {
  const names = CODES.map((c) => countryName(c, locale));
  const rest = names.filter((n) => n !== HOME_COUNTRY).sort((a, b) => a.localeCompare(b, locale));
  return [HOME_COUNTRY, ...rest];
}

export const COUNTRY_CODE_COUNT = CODES.length;
