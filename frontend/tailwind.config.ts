import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    // 12, 14, 16, 18, 20, 24, 30, 36 (body line height 1.5)
    fontSize: {
      xs: ['0.75rem', { lineHeight: '1.5' }],
      sm: ['0.875rem', { lineHeight: '1.5' }],
      base: ['1rem', { lineHeight: '1.5' }],
      lg: ['1.125rem', { lineHeight: '1.5' }],
      xl: ['1.25rem', { lineHeight: '1.25' }],
      '2xl': ['1.5rem', { lineHeight: '1.25' }],
      '3xl': ['1.875rem', { lineHeight: '1.25' }],
      '4xl': ['2.25rem', { lineHeight: '1.25' }],
    },
    extend: {
      colors: {
        // ── Semantic tokens (values live in src/index.css) ──
        page: 'rgb(var(--c-page) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--c-surface) / <alpha-value>)',
          muted: 'rgb(var(--c-surface-muted) / <alpha-value>)',
        },
        line: {
          DEFAULT: 'rgb(var(--c-line) / <alpha-value>)',
          strong: 'rgb(var(--c-line-strong) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--c-ink) / <alpha-value>)',
          body: 'rgb(var(--c-ink-body) / <alpha-value>)',
          muted: 'rgb(var(--c-ink-muted) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'rgb(var(--c-primary) / <alpha-value>)',
          hover: 'rgb(var(--c-primary-hover) / <alpha-value>)',
          pressed: 'rgb(var(--c-primary-pressed) / <alpha-value>)',
          soft: 'rgb(var(--c-primary-soft) / <alpha-value>)',
          on: 'rgb(var(--c-primary-on) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--c-accent) / <alpha-value>)',
          soft: 'rgb(var(--c-accent-soft) / <alpha-value>)',
          text: 'rgb(var(--c-accent-text) / <alpha-value>)',
          on: 'rgb(var(--c-accent-on) / <alpha-value>)',
        },
        success: {
          DEFAULT: 'rgb(var(--c-success) / <alpha-value>)',
          soft: 'rgb(var(--c-success-soft) / <alpha-value>)',
        },
        warning: {
          DEFAULT: 'rgb(var(--c-warning) / <alpha-value>)',
          soft: 'rgb(var(--c-warning-soft) / <alpha-value>)',
        },
        danger: {
          DEFAULT: 'rgb(var(--c-danger) / <alpha-value>)',
          text: 'rgb(var(--c-danger-text) / <alpha-value>)',
          soft: 'rgb(var(--c-danger-soft) / <alpha-value>)',
          on: 'rgb(var(--c-danger-on) / <alpha-value>)',
        },
        info: {
          DEFAULT: 'rgb(var(--c-info) / <alpha-value>)',
          soft: 'rgb(var(--c-info-soft) / <alpha-value>)',
        },
        hero: {
          DEFAULT: 'rgb(var(--c-hero) / <alpha-value>)',
          on: 'rgb(var(--c-hero-on) / <alpha-value>)',
        },
        scrim: 'rgb(var(--c-scrim) / <alpha-value>)',

        // ── Legacy palette: kept so unmigrated pages render; electric now follows the indigo primary ──
        navy: {
          50: '#F3F6FB',
          100: '#E4EAF4',
          200: '#C8D3E6',
          300: '#9DB0CF',
          400: '#6C86B4',
          500: '#4A669A',
          600: '#38507D',
          700: 'rgb(var(--color-navy-700) / <alpha-value>)',
          800: '#0F2656',
          900: 'rgb(var(--color-navy-900) / <alpha-value>)',
          950: '#070F26',
        },
        brand: {
          blue: 'rgb(var(--color-brand-blue) / <alpha-value>)',
          gold: 'rgb(var(--color-brand-gold) / <alpha-value>)',
        },
        electric: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
        },
        blue: {
          500: 'rgb(var(--color-blue-500) / <alpha-value>)',
        },
        sky: {
          100: 'rgb(var(--color-sky-100) / <alpha-value>)',
        },
        emerald: {
          500: 'rgb(var(--color-emerald-500) / <alpha-value>)',
        },
        amber: {
          400: 'rgb(var(--color-amber-400) / <alpha-value>)',
        },
        rose: {
          500: 'rgb(var(--color-rose-500) / <alpha-value>)',
        },
        slate: {
          50: 'rgb(var(--color-slate-50) / <alpha-value>)',
          200: 'rgb(var(--color-slate-200) / <alpha-value>)',
          700: 'rgb(var(--color-slate-700) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['"Inter Variable"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        display: ['"Inter Variable"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        devanagari: ['"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        input: 'var(--radius-input)',
        card: 'var(--radius-card)',
        hero: 'var(--radius-hero)',
      },
      // Two shadow levels only: card and popover (soft/lifted are legacy aliases)
      boxShadow: {
        card: 'var(--shadow-card)',
        popover: 'var(--shadow-popover)',
        soft: 'var(--shadow-card)',
        lifted: 'var(--shadow-popover)',
        focus: '0 0 0 3px rgb(var(--c-primary) / 0.3)',
      },
      maxWidth: {
        content: 'var(--max-content)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-down': {
          '0%': { opacity: '0', transform: 'translateY(-16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-gentle': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        pop: {
          '0%': { transform: 'scale(0.85)', opacity: '0' },
          '60%': { transform: 'scale(1.05)', opacity: '1' },
          '100%': { transform: 'scale(1)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-4deg)' },
          '50%': { transform: 'rotate(4deg)' },
        },
        flame: {
          '0%, 100%': { transform: 'scale(1) rotate(-2deg)' },
          '50%': { transform: 'scale(1.1) rotate(2deg)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.4s ease-out',
        'slide-up': 'slide-up 0.5s ease-out',
        'slide-down': 'slide-down 0.5s ease-out',
        'pulse-gentle': 'pulse-gentle 2s ease-in-out infinite',
        float: 'float 6s ease-in-out infinite',
        pop: 'pop 0.4s ease-out both',
        wiggle: 'wiggle 2.4s ease-in-out infinite',
        flame: 'flame 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
