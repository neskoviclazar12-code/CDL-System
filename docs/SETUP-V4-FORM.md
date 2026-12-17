# CDL System sajt V4: šta je novo i kako se pokreće forma

## Kako radi forma "Join the Network"

1. Prevoznik popuni formu na početnoj strani i klikne **Join the Network**.
2. Na njegovu adresu stiže mejl **"Confirm your email to finish joining CDL System"** sa dugmetom **Confirm my email**. Link važi 48 sati.
3. Klik vodi na stranicu `/confirm/`. Tamo klikne **Confirm my email** (drugi klik je namerno dodat, da antivirus programi koji sami otvaraju linkove ne bi poslali prijavu umesto čoveka).
4. Tek tada:
   - na **info@cdlsystem.com** stiže mejl **"New carrier request: [ime firme]"** sa svim podacima. Odgovor (Reply) ide direktno prevozniku.
   - prevozniku stiže zahvalnica **"Thank you. Your request is in."**

Ako ne potvrdi mejl, ništa ne stiže na info@ i ništa se ne čuva. Baza podataka nije potrebna: podaci putuju šifrovani u samom linku.

Zaštita od spama: skriveno polje (honeypot), provera adrese sajta s koje dolazi zahtev i obavezna potvrda mejla. Isti link kliknut dva puta ne šalje mejlove dva puta (u roku od 24 sata).

## Šta treba uraditi pre objave (jednom)

Mejlove šalje servis **Resend** (resend.com, besplatan do 3.000 mejlova mesečno).

1. Napravi nalog na resend.com.
2. **Domains → Add domain → cdlsystem.com.** Resend pokaže nekoliko DNS zapisa (SPF, DKIM). Upiši ih kod registrara domena i sačekaj da domen bude "Verified". Bez ovoga mejlovi idu u spam ili se ne šalju.
3. **API Keys → Create API key** (dozvola: Sending access). Kopiraj ključ (počinje sa `re_`).
4. U Vercel projektu: **Settings → Environment Variables** (Production) dodaj:

| Ime | Vrednost |
|---|---|
| `RESEND_API_KEY` | ključ iz koraka 3 |
| `FORM_SECRET` | bilo koji dugačak nasumičan tekst, najmanje 32 znaka (npr. iz generatora lozinki). Ne deli ga. |
| `MAIL_FROM` | `CDL System <no-reply@cdlsystem.com>` (adresa mora biti na verifikovanom domenu) |
| `NOTIFY_TO` | `info@cdlsystem.com` |
| `SITE_URL` | `https://cdlsystem.com` |

5. Uradi **Redeploy**. Zatim popuni formu svojim mejlom i proveri sva tri mejla.

Primer vrednosti je u `.env.example`.

## Struktura

- `public/` statični sajt (kao u V3)
- `api/apply.js` prima formu i šalje mejl za potvrdu
- `api/confirm.js` posle potvrde šalje upit na info@ i zahvalnicu prevozniku
- `api/_lib.js` zajedničke funkcije (šifrovanje linka, provera polja, izgled mejlova)
- `vercel.json` preusmerenja i zaglavlja

## Izmene u odnosu na V3

- Forma radi preko servera (gore). Ispod forme sada piše da stiže link za potvrdu.
- Nova stranica `/confirm/` (ne pojavljuje se u Google-u).
- Fontovi: Manrope 400 do 700 (woff2) i Instrument Serif Italic za kurzivne reči u naslovima, oba se učitavaju sa sajta. Naslovi su debljine 600, ne 700. Izbačen nekorišćen `Manrope_700Bold.ttf`.
- Sva preusmerenja su trajna (301/308).
- `/locations/` je ponovo prava stranica sa svih 48 država po regionima, u sitemap-u i u footeru svih stranica.
- SEO: novi title i meta opisi za Hire Drivers, How It Works, Recruiting Marketing, About i For Drivers. Na svim glavnim stranicama su podaci za Google: firma sa adresom i logom, usluga (početna), putanja stranice i FAQ gde postoji.
- `share.png` (875 KB) zamenjen sa `share.jpg` (106 KB) na svim stranicama.
- Privacy policy, Terms i SMS terms usklađeni sa sadašnjom formom: izbačene forme za recruitere, agencije, "Apply to join" i SMS kućica; dodat opis potvrde mejla i servisa za slanje mejlova. Datum važenja: December 17, 2026.
- `robots.txt` ne indeksira `/confirm/` i `/api/`.
