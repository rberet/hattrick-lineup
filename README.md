# Hattrick Lineup Assistant

A powerful lineup builder and match predictor for the Hattrick online football manager game. Import your actual Hattrick player data and build optimal lineups with real-time team rating calculations.

## Features

- **Player Data Import**: Import your Hattrick players via CHPP XML or JSON format
- **Interactive Lineup Builder**: Drag-and-drop players onto a visual football field
- **Tactic-Aware Auto-Optimize**: Globally assigns players and individual orders for the selected formation, tactic, and play style
- **Multiple Formations**: Support for 3-5-2, 3-4-3, 4-4-2, 4-3-3, 4-5-1, 5-4-1, 5-3-2, 2-5-3
- **Player Orders**: Set player behaviors (Normal, Offensive, Defensive, Towards Middle/Wing)
- **Team Ratings**: Real-time calculation of midfield, defense, and attack ratings
- **Match Predictor**: Predict match outcomes based on your lineup vs opponent ratings
- **Player Management**: View all players with skill levels, form, and status
- **Data Persistence**: Your data is saved locally in your browser
- **Export/Import**: Export your data as JSON for backup or sharing

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## How to Import Your Hattrick Data

### Option 1: CHPP XML
Export your players from a CHPP-enabled application and upload the XML file.

### Option 2: JSON Format
Paste JSON data with player information. Example format:

```json
{
  "Players": [
    {
      "PlayerID": 12345,
      "FirstName": "Marcus",
      "LastName": "Berg",
      "Age": 25,
      "PlayerForm": 7,
      "StaminaSkill": 8,
      "KeeperSkill": 1,
      "DefenderSkill": 3,
      "PlaymakerSkill": 4,
      "WingerSkill": 2,
      "PassingSkill": 6,
      "ScorerSkill": 14
    }
  ]
}
```

### Option 3: Sample Data
Load sample players to test the application features.

### Localized CSV exports

The CSV importer supports the Bosnian/Croatian/Serbian player export columns, including nationality, shirt number, coach status, specialty, availability, all skills, weeks in club, last-match information, and category. Last-match ratings are stored as historical information and are not treated as universal position ratings.

**Expected CSV headers** (Bosnian export, comma-separated):

```
Državljanstvo,Broj dresa,Ime,ID Igrača,Trener,Specijalnost,Bonus matičnog kluba,Povrede:,Upozorenja,Na transfer listi,Godina,Dana,TSI,Plata,Sedmica u klubu,Iskustvo,Vodstvo,Lojalnost,Forma,Izdržljivost,Golman,Odbrana,Veza,Krilo,Dodavanje,Napad,Prekidi,Datum posljednje utakmice,Ocjena sa posljednje utakmice,Pozicija na posljednjoj utakmici,Kategorija
```

Unmapped columns trigger a `console.warn` so you can detect format changes early.

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **UI Components**: shadcn/ui
- **State Management**: Zustand with persistence
- **Icons**: Lucide React

## Rating Calculations

The app uses a Hattrick-inspired approximation to calculate:
- Position contributions to team ratings
- Effective skill levels based on form and stamina
- Loyalty and mother club bonuses
- Match predictions based on rating comparisons

Auto-Optimize uses the same score shown on each field position. The score combines position-specific primary and secondary skills with form, stamina, loyalty, mother-club bonus, selected tactic, play style, specialty, and experience where relevant. The assignment is solved globally so one early position cannot consume a player needed for a better overall lineup.

### Internal conventions

- **Injury level**: `-1` = healthy, `0` = bruised (playable), `>0` = weeks injured (unavailable)
- **Cards**: `0` = none, `1` = yellow, `>=2` = suspended
- **Position ratings**: stored with underscore keys (`CD_O`, `WB_TM`, etc.) to avoid whitespace issues
- **Rating color scale**: `0-20` Hattrick skill scale (red < 3, orange < 5, yellow < 7, green < 9, blue < 12, indigo < 15, purple >= 15)
- **Match prediction**: Poisson distribution over expected goals derived from sector attack/defense ratios and possession

## SEO, AI search (AIO/GEO) & deployment

- All site-wide SEO constants live in `src/lib/site.ts` (URL, title, description, author, formation list derived from the engine).
- Optional environment variables:
  - `NEXT_PUBLIC_SITE_URL` - canonical origin (defaults to `https://hattrick-lineup.vercel.app`); used by metadata, JSON-LD, `robots.txt` and `sitemap.xml`.
  - `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` / `NEXT_PUBLIC_BING_SITE_VERIFICATION` - Search Console / Bing Webmaster verification tokens.
- `src/app/page.tsx` emits one connected JSON-LD `@graph` (WebSite, WebPage, WebApplication, SoftwareSourceCode, Person, Organization, FAQPage, HowTo). The FAQ markup is generated from the English dictionary so it always matches the visible FAQ.
- `public/llms.txt` and `public/llms-full.txt` give AI assistants an accurate, citable summary; keep them in sync with features and bump `CONTENT_LAST_MODIFIED` when content changes.
- The UI language switches client-side on a single URL, so no `hreflang` alternates are emitted.

## License

MIT
