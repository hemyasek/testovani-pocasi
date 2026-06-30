# HEMYHO POČASÍ

Prémiový meteo dashboard pro Valašské Meziříčí.

## Co stránka ukazuje

- živý radar z RainVieweru
- aktuální počasí a 7denní předpověď z Open-Meteo
- kvalitu ovzduší z Open-Meteo Air Quality
- hodinovou předpověď, srážky, vítr a AQI přehled

## Lokální spuštění

```bash
node server.js
```

Pak otevři:

```text
http://localhost:5173/
```

Alternativně lze použít `npm start`, pokud PowerShell na tvém Windows neblokuje `npm.ps1`.

## Veřejná URL přes Vercel

1. Vytvoř účet nebo se přihlas na https://vercel.com.
2. Nahraj projekt na GitHub, případně použij Vercel CLI.
3. Ve Vercelu klikni na **Add New Project**.
4. Vyber repozitář s tímto projektem.
5. Framework preset nech jako **Other**.
6. Build command nech prázdný.
7. Output directory nech prázdný.
8. Deployni projekt.

Po deployi dostaneš veřejnou adresu ve tvaru:

```text
https://nazev-projektu.vercel.app
```

## Kontaktní formulář

Formulář posílá zprávy přes serverless endpoint `/api/contact`. Aby fungoval na Vercelu, nastav v projektu tyto Environment Variables:

```text
RECAPTCHA_SITE_KEY=veřejný site key z Google reCAPTCHA v3
RECAPTCHA_SECRET_KEY=tajný secret key z Google reCAPTCHA v3
RESEND_API_KEY=API klíč z Resendu
RESEND_FROM_EMAIL=HEMYHO POCASI <noreply@tvoje-domena.cz>
CONTACT_TO_EMAIL=kubanovakpolicna@seznam.cz
RECAPTCHA_MIN_SCORE=0.5
```

`RESEND_FROM_EMAIL` by měl používat doménu ověřenou v Resendu. Bez těchto proměnných formulář z bezpečnostních důvodů zprávy neodešle.

## Data a atribuce

Radarové dlaždice poskytuje RainViewer. Počasí a kvalitu ovzduší poskytuje Open-Meteo. Mapový podklad používá OpenStreetMap.
