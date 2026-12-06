import { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { Combobox } from '@/components/ui/Combobox';
import { Input } from '@/components/ui/Input';
import { countryNames, HOME_COUNTRY } from '@/data/countries';
import { INDIA_STATES, OTHER_PLACE, citiesOf } from '@/data/indiaLocations';

export interface LocationValue {
  country: string;
  state: string;
  city: string;
}

interface Props {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
  errors?: Partial<Record<keyof LocationValue, string>>;
}

/** What each choice resets: changing the country clears state and city; changing the state clears the city. */
export function nextLocation(current: LocationValue, patch: Partial<LocationValue>): LocationValue {
  if (patch.country !== undefined && patch.country !== current.country) return { country: patch.country, state: '', city: '' };
  if (patch.state !== undefined && patch.state !== current.state) return { ...current, state: patch.state, city: '' };
  return { ...current, ...patch };
}

/**
 * Country first (anyone can search all countries), then the state (Indian states only),
 * then a city from that state. Outside India, state and city are typed; any Indian town
 * missing from the list can be typed too using "Other".
 */
export function LocationFields({ value, onChange, errors }: Props) {
  const countries = useMemo(() => countryNames(), []);
  const isIndia = value.country === HOME_COUNTRY;
  const cities = useMemo(() => (isIndia && value.state ? [...citiesOf(value.state), OTHER_PLACE] : []), [isIndia, value.state]);
  // "Other" lets people type a place that is not in the list
  const [otherChosen, setOtherChosen] = useState(false);
  const typedCity = isIndia && value.state !== '' && value.city !== '' && !cities.includes(value.city);
  const showTypedCity = isIndia && value.state !== '' && (otherChosen || typedCity);
  const cityChoice = showTypedCity ? OTHER_PLACE : value.city;
  const update = (patch: Partial<LocationValue>) => {
    const next = nextLocation(value, patch);
    if (next.country !== value.country || next.state !== value.state) setOtherChosen(false);
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <Combobox
        label="Country"
        required
        options={countries}
        value={value.country}
        onChange={(country) => update({ country })}
        placeholder="Search your country"
        error={errors?.country}
      />

      {isIndia ? (
        <>
          <Combobox
            label="State / Union Territory"
            required
            options={INDIA_STATES}
            value={value.state}
            onChange={(state) => update({ state })}
            placeholder="Search your state"
            error={errors?.state}
          />
          <Combobox
            label="City"
            required
            options={cities}
            value={cityChoice}
            onChange={(city) => {
              if (city === OTHER_PLACE) {
                setOtherChosen(true);
                onChange({ ...value, city: '' });
              } else {
                setOtherChosen(false);
                update({ city });
              }
            }}
            placeholder={value.state ? 'Search your city' : 'Choose a state first'}
            disabled={!value.state}
            helperText={value.state ? 'Not listed? Choose "Other" and type it.' : undefined}
            error={errors?.city}
          />
          {showTypedCity && (
            <Input
              label="Your city or town"
              placeholder="Type your city or town"
              leftIcon={<MapPin className="h-4 w-4" aria-hidden />}
              value={value.city}
              onChange={(e) => update({ city: e.target.value })}
              autoFocus
              required
            />
          )}
        </>
      ) : (
        <>
          <Input
            label="State / Province / Region"
            placeholder="Optional"
            value={value.state}
            onChange={(e) => update({ state: e.target.value })}
            error={errors?.state}
          />
          <Input
            label="City"
            placeholder="Your city or town"
            leftIcon={<MapPin className="h-4 w-4" aria-hidden />}
            value={value.city}
            onChange={(e) => update({ city: e.target.value })}
            error={errors?.city}
            required
          />
        </>
      )}
    </div>
  );
}
