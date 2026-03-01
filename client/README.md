# Smart Cutoff-Based College Predictor (Frontend)

Frontend for the Smart Cutoff-Based College Predictor built with React + Vite.

## Run Locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Official College Logos

This project is already wired to show official logos in the result cards.

- Put logo files in: `client/public/logos`
- Naming rules and college mapping: `client/public/logos/README.md`
- Supported extensions: `.png`, `.jpg`, `.jpeg`, `.svg`, `.webp`

After adding files, restart frontend dev server and refresh the page.

## Result Card Features

- College logo + name
- College type badge (Govt / Govt-Aided / Private)
- Chance badge (High / Medium / Low)
- Trend arrow (↑ / ↓ / →)
- Admission Probability (%)
- Cutoff comparison bar
