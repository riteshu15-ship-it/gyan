import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ComboboxProps {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** Text shown when the search matches nothing */
  emptyText?: string;
}

/** Options that start with the search come first, then ones that merely contain it. */
export function filterOptions(options: readonly string[], query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...options];
  const starts: string[] = [];
  const contains: string[] = [];
  for (const o of options) {
    const lower = o.toLowerCase();
    if (lower.startsWith(q)) starts.push(o);
    else if (lower.includes(q)) contains.push(o);
  }
  return [...starts, ...contains];
}

/**
 * A searchable dropdown: type to narrow the list, then pick with the mouse, finger or arrow keys + Enter.
 * Follows the ARIA combobox pattern (labelled input, listbox, active option announced).
 */
export function Combobox({ label, options, value, onChange, placeholder, helperText, error, required, disabled, emptyText = 'No match found' }: ComboboxProps) {
  const uid = useId();
  const inputId = `${uid}-input`;
  const listId = `${uid}-list`;
  const helpId = `${uid}-help`;
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const shown = useMemo(() => filterOptions(options, query), [options, query]);
  // While closed show the chosen value; while open show what is being typed
  const text = open ? query : value;

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
    }
  }, [active, open]);

  const choose = (option: string) => {
    onChange(option);
    setOpen(false);
    setQuery('');
  };

  const openList = () => {
    if (disabled) return;
    setOpen(true);
    setQuery('');
    const idx = options.indexOf(value);
    setActive(idx >= 0 ? idx : 0);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) openList();
      else setActive((a) => Math.min(a + 1, Math.max(shown.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (open) setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      if (open && shown[active]) {
        e.preventDefault();
        choose(shown[active]);
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        setQuery('');
      }
    } else if (e.key === 'Tab') {
      setOpen(false);
      setQuery('');
    }
  };

  const describedBy = error ? `${helpId}-error` : helperText ? helpId : undefined;

  return (
    <div className="space-y-1.5" ref={wrapRef}>
      <label htmlFor={inputId} className="text-sm font-semibold text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger-text" aria-hidden>*</span>}
      </label>
      <div className="relative">
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && shown[active] ? `${uid}-opt-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          aria-required={required}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={disabled}
          placeholder={placeholder}
          value={text}
          onFocus={openList}
          onClick={() => !open && openList()}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onBlur={() => {
            // Typing a full name exactly (any capitals) selects it; otherwise keep the previous choice
            const exact = options.find((o) => o.toLowerCase() === query.trim().toLowerCase());
            if (open && exact && exact !== value) onChange(exact);
            setOpen(false);
            setQuery('');
          }}
          onKeyDown={onKeyDown}
          className={cn(
            'flex h-11 w-full rounded-input border bg-surface pl-3.5 pr-10 text-sm text-ink outline-none transition duration-150',
            'placeholder:text-ink-muted focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
            error ? 'border-danger focus:border-danger focus:ring-danger/30' : 'border-line-strong hover:border-ink-muted focus:border-primary focus:ring-primary/30'
          )}
        />
        <ChevronDown
          aria-hidden
          className={cn('pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted transition-transform', open && 'rotate-180')}
        />

        {open && (
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={label}
            className="glass-nav absolute z-30 mt-1 max-h-60 w-full overflow-y-auto overscroll-contain rounded-card py-1"
          >
            {shown.length === 0 ? (
              <li role="presentation" className="px-3.5 py-3 text-sm text-ink-muted">
                {emptyText}
              </li>
            ) : (
              shown.map((option, i) => (
                <li
                  key={option}
                  id={`${uid}-opt-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={option === value}
                  // mousedown (not click) so the input keeps focus and blur does not close the list first
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choose(option);
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    'flex min-h-[44px] cursor-pointer items-center justify-between gap-2 px-3.5 text-sm',
                    i === active ? 'bg-primary-soft text-primary' : 'text-ink-body',
                    option === value && 'font-semibold'
                  )}
                >
                  <span className="min-w-0 truncate">{option}</span>
                  {option === value && <Check className="h-4 w-4 shrink-0" aria-hidden />}
                </li>
              ))
            )}
          </ul>
        )}
      </div>
      {error ? (
        <p id={`${helpId}-error`} role="alert" className="text-xs font-medium text-danger-text">
          {error}
        </p>
      ) : helperText ? (
        <p id={helpId} className="text-xs text-ink-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
