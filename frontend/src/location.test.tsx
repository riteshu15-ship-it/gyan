// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { COUNTRY_CODE_COUNT, countryNames, HOME_COUNTRY } from '@/data/countries';
import { INDIA_LOCATIONS, INDIA_STATES, citiesOf } from '@/data/indiaLocations';
import { nextLocation, LocationFields } from '@/components/auth/LocationFields';
import { Combobox, filterOptions } from '@/components/ui/Combobox';
import { registerStep2Schema } from '@/lib/validators';

const text = (html: string) => html.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('countries', () => {
  const names = countryNames();

  it('lists every country once, India first, and every code resolves to a real name', () => {
    expect(names).toHaveLength(COUNTRY_CODE_COUNT);
    expect(new Set(names).size).toBe(names.length);
    expect(names[0]).toBe(HOME_COUNTRY);
    expect(names.some((n) => /^[A-Z]{2}$/.test(n))).toBe(false); // a bare code means the name lookup failed
    expect(COUNTRY_CODE_COUNT).toBeGreaterThanOrEqual(235);
  });

  it('includes well-known countries, and the rest are A to Z', () => {
    for (const c of ['United States', 'United Kingdom', 'Nepal', 'Bangladesh', 'Australia', 'Canada', 'Singapore', 'United Arab Emirates']) {
      expect(names).toContain(c);
    }
    const rest = names.slice(1);
    expect(rest).toEqual([...rest].sort((a, b) => a.localeCompare(b, 'en')));
  });
});

describe('India states and cities', () => {
  it('has all 28 states and 8 union territories', () => {
    expect(INDIA_STATES).toHaveLength(36);
    for (const s of ['Maharashtra', 'Goa', 'Kerala', 'Uttar Pradesh', 'West Bengal', 'Tamil Nadu', 'Delhi', 'Ladakh', 'Puducherry', 'Chandigarh', 'Jammu and Kashmir', 'Andaman and Nicobar Islands', 'Lakshadweep', 'Dadra and Nagar Haveli and Daman and Diu']) {
      expect(INDIA_STATES).toContain(s);
    }
  });

  it('gives every state at least one city, with no repeats, sorted A to Z', () => {
    for (const state of INDIA_STATES) {
      const cities = INDIA_LOCATIONS[state];
      expect(cities.length, state).toBeGreaterThan(0);
      expect(new Set(cities).size, state).toBe(cities.length);
      expect(cities, state).toEqual([...cities].sort((a, b) => a.localeCompare(b, 'en')));
    }
  });

  it('only offers a state its own cities', () => {
    expect(citiesOf('Maharashtra')).toContain('Mumbai');
    expect(citiesOf('Maharashtra')).toContain('Pune');
    expect(citiesOf('Goa')).not.toContain('Mumbai');
    expect(citiesOf('Kerala')).toContain('Kochi');
    expect(citiesOf('Karnataka')).toContain('Bengaluru');
    expect(citiesOf('Tamil Nadu')).not.toContain('Kochi');
    expect(citiesOf('Not a state')).toEqual([]);
  });

  it('keeps the state list to India only (no foreign regions)', () => {
    expect(INDIA_STATES).not.toContain('California');
    expect(INDIA_STATES).not.toContain('Punjab, Pakistan');
  });
});

describe('location choices reset the ones below them', () => {
  const current = { country: 'India', state: 'Maharashtra', city: 'Mumbai' };

  it('changing the state clears the city', () => {
    expect(nextLocation(current, { state: 'Goa' })).toEqual({ country: 'India', state: 'Goa', city: '' });
  });

  it('changing the country clears state and city', () => {
    expect(nextLocation(current, { country: 'Nepal' })).toEqual({ country: 'Nepal', state: '', city: '' });
  });

  it('choosing the same value again keeps everything', () => {
    expect(nextLocation(current, { state: 'Maharashtra' })).toEqual(current);
    expect(nextLocation(current, { city: 'Pune' })).toEqual({ ...current, city: 'Pune' });
  });
});

describe('search ordering', () => {
  it('puts names that start with the search first, then names that contain it', () => {
    expect(filterOptions(['Zimbabwe', 'Nepal', 'Bangladesh', 'Bahrain'], 'ba')).toEqual(['Bangladesh', 'Bahrain', 'Zimbabwe']);
  });

  it('is case-insensitive and returns everything for an empty search', () => {
    expect(filterOptions(['Delhi', 'Mumbai'], 'MUM')).toEqual(['Mumbai']);
    expect(filterOptions(['Delhi', 'Mumbai'], '  ')).toEqual(['Delhi', 'Mumbai']);
    expect(filterOptions(['Delhi'], 'zzz')).toEqual([]);
  });
});

describe('Combobox markup', () => {
  it('is a labelled, closed combobox showing the current value', () => {
    const html = renderToString(<Combobox label="Country" options={['India', 'Nepal']} value="India" onChange={() => undefined} required />);
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-autocomplete="list"');
    expect(html).toContain('value="India"');
    expect(text(html)).toContain('Country');
    expect(html).not.toContain('role="listbox"');
  });

  it('shows an error message tied to the field', () => {
    const html = renderToString(<Combobox label="State" options={['Goa']} value="" onChange={() => undefined} error="Choose your state" />);
    expect(html).toContain('aria-invalid="true"');
    expect(text(html)).toContain('Choose your state');
  });
});

describe('LocationFields', () => {
  it('for India shows country, state and a city picker that waits for the state', () => {
    const html = renderToString(<LocationFields value={{ country: 'India', state: '', city: '' }} onChange={() => undefined} />);
    const t = text(html);
    expect(t).toContain('Country');
    expect(t).toContain('State / Union Territory');
    expect(t).toContain('City');
    expect(html).toContain('Choose a state first');
    expect(html).toContain('disabled');
  });

  it('outside India the state and city are typed', () => {
    const html = renderToString(<LocationFields value={{ country: 'Nepal', state: '', city: '' }} onChange={() => undefined} />);
    expect(text(html)).toContain('State / Province / Region');
    expect(html).not.toContain('State / Union Territory');
  });

  it('a city that is not in the list opens the typed field', () => {
    const html = renderToString(<LocationFields value={{ country: 'India', state: 'Goa', city: 'Tiny Village' }} onChange={() => undefined} />);
    expect(text(html)).toContain('Your city or town');
  });
});

describe('registration step 2 location rules', () => {
  const base = { dateOfBirth: '2000-01-01', guardianConsent: false };

  it('India needs a state and a city', () => {
    expect(registerStep2Schema.safeParse({ ...base, country: 'India', state: '', city: 'Mumbai' }).success).toBe(false);
    expect(registerStep2Schema.safeParse({ ...base, country: 'India', state: 'Maharashtra', city: '' }).success).toBe(false);
    expect(registerStep2Schema.safeParse({ ...base, country: 'India', state: 'Maharashtra', city: 'Mumbai' }).success).toBe(true);
  });

  it('other countries need a city but not a state', () => {
    expect(registerStep2Schema.safeParse({ ...base, country: 'Singapore', state: '', city: 'Singapore' }).success).toBe(true);
    expect(registerStep2Schema.safeParse({ ...base, country: 'Singapore', state: '', city: '   ' }).success).toBe(false);
  });

  it('needs a country', () => {
    expect(registerStep2Schema.safeParse({ ...base, country: '', state: '', city: 'X' }).success).toBe(false);
  });
});
