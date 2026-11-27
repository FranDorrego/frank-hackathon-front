import type { Config } from 'tailwindcss';

// Semantic tokens follow the ArduMaker design system (ardumaker-front-base): same HSL values for
// background, foreground, primary/brand blue, muted, border and radius. See src/styles/tokens.css.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '1rem', screens: { '2xl': '1200px' } },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: { DEFAULT: 'hsl(var(--primary))', foreground: 'hsl(var(--primary-foreground))' },
        action: { DEFAULT: 'hsl(var(--action))', foreground: 'hsl(var(--action-foreground))' },
        muted: { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
        card: { DEFAULT: 'hsl(var(--card))', foreground: 'hsl(var(--card-foreground))' },
        ink: { DEFAULT: 'hsl(var(--ink))', soft: 'hsl(var(--ink-soft))', line: 'hsl(var(--ink-line))', text: 'hsl(var(--ink-text))', mute: 'hsl(var(--ink-mute))' },
        success: 'hsl(var(--success))',
        warning: 'hsl(var(--warning))',
        danger: 'hsl(var(--danger))',
        logo: { yellow: 'hsl(var(--logo-yellow))', red: 'hsl(var(--logo-red))', green: 'hsl(var(--logo-green))', sky: 'hsl(var(--logo-sky))' },
      },
      borderRadius: { lg: 'var(--radius)', md: 'calc(var(--radius) - 2px)', sm: 'calc(var(--radius) - 4px)', xl: 'calc(var(--radius) + 4px)', '2xl': 'calc(var(--radius) + 8px)' },
      fontFamily: {
        display: ['Bricolage Grotesque Variable', 'IBM Plex Sans', 'system-ui', 'sans-serif'],
        sans: ['IBM Plex Sans', 'ui-sans-serif', 'system-ui', 'sans-serif', 'Apple Color Emoji', 'Segoe UI Emoji'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      keyframes: {
        aurora: { '0%, 100%': { transform: 'translateY(0px)' }, '50%': { transform: 'translateY(-12px)' } },
        'gradient-x': { '0%, 100%': { backgroundPosition: '0% 50%' }, '50%': { backgroundPosition: '100% 50%' } },
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        blink: { '0%, 80%, 100%': { opacity: '0.2' }, '40%': { opacity: '1' } },
      },
      animation: {
        aurora: 'aurora 4s ease-in-out 7.5 forwards',
        'gradient-x': 'gradient-x 6s ease 5 forwards',
        'fade-up': 'fade-up .35s ease-out both',
        blink: 'blink 1.2s infinite both',
      },
    },
  },
  plugins: [],
} satisfies Config;
