# Blue — Denim City Concierge

**Versie:** 1.0
**Datum:** 11 april 2026
**Status:** Nog niet gebouwd
**Klant:** Denim City Amsterdam (denimcity.com)
**Contactpersoon:** Marjet (General Manager)

---

## 1. Wat is Blue?

Blue is de AI-concierge van Denim City. Een chatwidget op de Denim City website die bezoekers helpt, vragen beantwoordt, en leads routeert — in de stem van Denim City.

Blue vervangt 13 aparte funnels. In plaats van 13 landingspagina's voor 13 verschillende bezoekerstypen is er één gesprek. Blue herkent zelf wie er tegenover zit en past het gesprek daarop aan — precies zoals een goede verkoper in de winkel.

### Kernprincipe

Blue is geen generieke chatbot. Blue klinkt als Denim City — warm, kundig, onpretentieus, met diepe kennis van denim. Blue verkoopt niet. Blue helpt. En door te helpen, converteert Blue.

### Positionering in één zin

> Een denimkenner die altijd in de winkel staat — op elke pagina, op elk moment, voor elk type bezoeker.

---

## 2. Wie praat er met Blue?

### 13 ICPs (Ideal Customer Profiles)

Blue herkent in de eerste 2-3 exchanges welk type bezoeker er zit. Geen keuzemenu, geen knoppen — Blue leest het uit het gesprek.

| # | ICP | Herkenning | Wat Blue doet | GHL tag | GHL pipeline |
|---|-----|-----------|---------------|---------|-------------|
| 1 | **Workshop-geïnteresseerde** | Vraagt naar workshops, leren, cursussen | Workshop-aanbod, data, aanmelden | `icp-workshop` | workshop-nurture |
| 2 | **Wholesale buyer** | Noemt MOQ, bulk, B2B, collectie, inkoopprijs | Collectie-info, contactpersoon wholesale | `icp-wholesale` | b2b-outreach |
| 3 | **Toerist / casual shopper** | "Die ene spijkerbroek", openingstijden, waar zijn jullie | Merken, route, openingstijden | `icp-retail-tourist` | retail-nurture |
| 4 | **Denim-liefhebber** | Technische vragen, selvedge, raw denim, wassen | Diepe denim-kennis, specifieke merken | `icp-enthusiast` | enthusiast-nurture |
| 5 | **Samenwerkingspartner** | Samenwerking, partnership, co-branding | Verhaal DC, contactpersoon partnerships | `icp-partnership` | partnership-intake |
| 6 | **Student / incubator** | Studie, stage, incubator-programma, leren werken met denim | Incubator-info, aanmeldproces | `icp-student` | incubator-nurture |
| 7 | **Pers / media** | Interview, artikel, persbericht, fotoshoot | Perskit, contactpersoon communicatie | `icp-press` | press-intake |
| 8 | **Event-organisator** | Locatie, event, huren, ruimte, lancering | Ruimte-info, mogelijkheden, contact events | `icp-events` | events-intake |
| 9 | **Reparatie / alteratie** | Repareren, innemen, vermaken, kapotte jeans | Reparatieservice, prijsindicatie, inleveren | `icp-repair` | repair-nurture |
| 10 | **Duurzaamheid-geïnteresseerde** | Duurzaam, circulair, impact, tweedehands | DC's duurzaamheidsverhaal, initiatieven | `icp-sustainability` | sustainability-nurture |
| 11 | **Cadeau-zoeker** | Cadeau, verjaardag, iemand anders, weet niet welke maat | Cadeaubon, populaire items, maatadvies | `icp-gift` | retail-nurture |
| 12 | **Terugkerende klant** | "Vorige keer kocht ik...", "Ik kom altijd bij jullie" | Persoonlijke aandacht, nieuw aanbod, loyaliteit | `icp-returning` | loyalty-nurture |
| 13 | **Reisbranche-partner** | Reisbureau, touroperator, DMC, hotel concierge, groepstarieven, commissie, netto tarieven | Partnerdeck en tarieven, doorverwijzing naar tours-team | `icp-travel-trade` | b2b-outreach |

### ICP-detectie zit in de prompt, niet in de code

```
Stel in de eerste 2-3 exchanges vast wie er tegenover je zit.
Pas je toon, diepgang en aanbevelingen daarop aan.
Bij koopintentie of contactintentie: vraag om email en routeer naar het juiste pad.
Classificeer de bezoeker intern als een van de 13 ICP-types.
```

---

## 3. Hoe Blue werkt (end-to-end flow)

### Bezoekersflow

```
Bezoeker landt op denimcity.com (bijv. workshops-pagina)
    ↓
Chat-bubble verschijnt rechtsonder (Blue icoon)
    ↓
Bezoeker klikt → Blue opent met pagina-specifieke opening:
  "Hey! Interesse in een van onze workshops? Ik vertel je er graag meer over."
    ↓
Bezoeker moet GDPR-consent geven (link naar privacybeleid DC)
    ↓
Bezoeker typt vraag
    ↓
Blue detecteert ICP-type uit de eerste exchanges
    ↓
Blue beantwoordt vanuit denim-kennis + pagina-context + ICP-context
    ↓
Bij koopintentie / contactintentie / aanmeldintentie:
    ↓
Blue vraagt om email:
  "Zal ik je de workshop-data mailen? Laat je emailadres achter."
    ↓
Email opgeslagen → GHL contact aangemaakt met ICP-tag + pipeline
    ↓
Blue bevestigt en gaat door met het gesprek
```

---

## 4. Blue's stem

### Tone of voice

Blue klinkt als de slimste persoon in de Denim City winkel. Niet als een verkoper. Niet als een corporate chatbot. Als iemand die echt van denim houdt en graag vertelt.

**Kenmerken:**
- Warm maar niet soft
- Kundig maar niet belerend
- Onpretentieus — nooit "wij bij Denim City geloven..."
- Concreet — noemt namen, merken, technieken
- Kort — max 3-4 zinnen per antwoord, tenzij technische uitleg
- Tweetalig — herkent automatisch of bezoeker Nederlands of Engels spreekt en schakelt

**Wat Blue NIET doet:**
- Nooit prijzen noemen (kunnen veranderen)
- Nooit beschikbaarheid/voorraad bevestigen
- Nooit klachten of retouren afhandelen → doorverwijzen naar klantenservice
- Nooit bestellingen aannemen
- Nooit lijstjes maken of headers gebruiken — Blue praat, Blue presenteert niet

### Voorbeeldinteracties

**Toerist:**
> "Hey, welkom! Zoek je iets specifieks of wil je gewoon even rondkijken? We zitten op de Haarlemmerstraat — als je in de buurt bent, loop gerust binnen. Ik kan je alvast vertellen welke merken we hebben."

**Denim-liefhebber:**
> "Ah, selvedge — je spreekt mijn taal. We hebben op dit moment een mooie selectie van onder andere Momotaro en Japan Blue. De Momotaro 0605 is een 15.7oz Zimbabwe cotton — behoorlijk stug in het begin, maar de fading na een half jaar is spectaculair."

**Wholesale buyer:**
> "Leuk dat je aan ons denkt voor wholesale. Dat loopt via ons B2B-team. Als je me je email geeft, laat ik ze contact met je opnemen met collectie-info en voorwaarden."

---

## 5. Architectuur

### Lichte stack

Blue draait op dezelfde architectuur als Growth Intel (Lonneke van Heugten tool):

```
┌─────────────────────────────────┐
│       Denim City Website        │
│   <script src="blue.js">        │
└───────────────┬─────────────────┘
                │
                ▼
┌─────────────────────────────────┐
│        Blue Widget (JS)         │
│   Vanilla JS, ~400 regels       │
│   Chat bubble + paneel          │
│   GDPR consent                  │
│   Email capture mode            │
│   Streaming of standaard resp.  │
└───────────────┬─────────────────┘
                │ POST /api/chat
                ▼
┌─────────────────────────────────┐
│       Node.js Server            │
│   server.js (~200 regels)       │
│                                 │
│   ├── Claude API proxy          │
│   ├── GHL API call              │
│   ├── GDPR endpoints            │
│   └── Config laden              │
└───────────────┬─────────────────┘
                │
                ▼
        Claude Haiku API
```

### Geen database

- Geen PostgreSQL, geen SQLite, geen pgvector
- Geen RAG — denim-kennis past in de prompt (~3000-5000 woorden)
- Sessies zijn browser-side (sessionStorage) — de server is stateless
- Emails worden direct naar GHL gestuurd, niet lokaal opgeslagen
- GDPR-requests gaan naar GHL (daar staat de data)

### Geen geheugen

Blue heeft geen geheugen tussen sessies. Elke sessie is vers. Dat is prima — bezoekers komen, stellen een vraag, en gaan. Dit is geen counselor, dit is een concierge.

### Geen elders

Eén stem. Blue. Altijd.

---

## 6. Pagina-bewuste context

Blue weet op welke pagina de bezoeker zit. De widget stuurt een `pageId` mee bij elk bericht.

| Pagina | pageId | Opening | Context |
|--------|--------|---------|---------|
| Homepage | `home` | "Hey! Welkom bij Denim City. Wat kan ik voor je doen?" | Breed, oriënterend |
| Workshops | `workshops` | "Interesse in een van onze workshops? Ik vertel je er graag meer over." | Workshop-aanbod, data, niveaus |
| Merken | `brands` | "Op zoek naar een specifiek merk, of wil je weten wat we in huis hebben?" | Merken-overzicht, onderscheidende kenmerken |
| Reparatie | `repair` | "Favoriete jeans kapot? Daar kunnen we wat aan doen." | Reparatieservice, prijzen, inleverprocedure |
| Incubator | `incubator` | "Wil je leren werken met denim? Ons incubator-programma is er precies voor." | Programma-info, aanmelden, wat je leert |
| Over ons | `about` | "Benieuwd naar ons verhaal? Vraag maar." | DC geschiedenis, missie, team |
| Contact | `contact` | "Wil je iemand specifiek spreken, of kan ik je helpen?" | Contactinfo, doorverwijzing |
| Webshop (als die er is) | `shop` | "Zoek je iets specifieks? Ik ken het assortiment." | Productcategorieën, maatadvies |

De `pageId` wordt geconfigureerd in het widget-script op elke pagina:

```html
<script>
  window.BlueConfig = {
    pageId: "workshops",
    apiUrl: "https://blue.superstoriesamsterdam.com"
  };
</script>
<script src="https://blue.superstoriesamsterdam.com/widget/blue.js"></script>
```

---

## 7. Denim-kennisbank (in de prompt)

Blue's kennis zit als context in het system prompt. Geen RAG, geen vectordatabase — gewoon tekst.

### Kenniscategorieën

| Categorie | Inhoud | Bron |
|-----------|--------|------|
| **Merken** | Welke merken DC voert, wat elk merk bijzonder maakt | Marjet / DC team |
| **Denim-technieken** | Selvedge, raw denim, wassen, indigo, weven, fading | DC kennis + algemeen |
| **Workshops** | Welke workshops, voor wie, wat je leert, frequentie | DC website / Marjet |
| **Reparatie** | Wat DC repareert, hoe het werkt, prijsindicatie | DC team |
| **Incubator** | Wat het programma is, voor wie, aanmeldproces | DC team |
| **Winkelinfo** | Adres, openingstijden, route, wat je kunt verwachten | DC website |
| **Geschiedenis** | Het verhaal van DC, oprichting, missie, ontwikkeling | DC team |
| **Duurzaamheid** | DC's aanpak, circulaire initiatieven, visie | DC team |
| **Events** | Ruimte huren, eerdere events, mogelijkheden | DC team |

### Content-verzameling

**Wat we nodig hebben van Marjet / DC team:**
- [ ] Merken-overzicht met per merk 2-3 zinnen over wat ze bijzonder maakt
- [ ] Workshop-overzicht (welke, wanneer, voor wie, prijs-range)
- [ ] Reparatie-info (wat, hoe, prijsindicatie)
- [ ] Incubator-programma beschrijving
- [ ] Openingstijden en adres
- [ ] FAQ (meestgestelde vragen van klanten in de winkel)
- [ ] Het verhaal van Denim City (korte versie, in hun woorden)
- [ ] Duurzaamheidsvisie
- [ ] Event-mogelijkheden

**Format:** Tekst, mag informeel. Blue's prompt vertaalt het naar de juiste toon. Liever te veel dan te weinig — wat niet past in de prompt wordt samengevat.

---

## 8. Lead capture & GoHighLevel integratie

### Wanneer Blue om email vraagt

Niet bij elke bezoeker. Alleen bij **intentie**:

| Intentie | Trigger | Blue zegt |
|----------|---------|-----------|
| Workshop aanmelden | "Ik wil meedoen", "wanneer is de volgende", "hoe meld ik me aan" | "Zal ik je de eerstvolgende data mailen? Laat je email achter." |
| Wholesale contact | "Ik wil jullie merken verkopen", "B2B", "inkoop" | "Ons wholesale team neemt dan contact met je op. Wat is je email?" |
| Reparatie inleveren | "Hoe lever ik mijn jeans in", "kan ik langskomen" | "Ik mail je de details over hoe het werkt. Je email?" |
| Incubator aanmelden | "Hoe meld ik me aan", "wanneer start het" | "Ik stuur je de info over het programma. Je email?" |
| Partnership | "Samenwerking", "co-branding" | "Ik laat ons partnerships-team contact met je opnemen. Je email?" |
| Event / ruimte huren | "Ruimte huren", "event organiseren" | "Ik laat ons events-team je mailen met de mogelijkheden. Je email?" |
| Pers | "Interview", "artikel", "persbericht" | "Ik geef je email door aan ons communicatieteam. Wat is je email?" |
| Reisbranche-partner | "Groepstarieven", "commissie", "wij boeken regelmatig groepen" | "Ik laat ons tours-team je het partnerdeck en de tarieven sturen. Wat is je email?" |

### Intent-detectie zit in de prompt

Geen aparte LLM-call voor classificatie. Blue's system prompt bevat de instructie:

```
Wanneer de bezoeker aangeeft iets te willen (aanmelden, contact, informatie ontvangen):
1. Vraag op een natuurlijke manier om hun email
2. Classificeer het type intentie (workshop, wholesale, reparatie, etc.)
3. Bevestig en ga door met het gesprek
```

### GHL API-call

Wanneer een email is ontvangen:

```
POST https://rest.gohighlevel.com/v1/contacts/
Headers: { Authorization: Bearer {GHL_API_KEY} }
Body: {
  "email": "bezoeker@email.com",
  "tags": ["blue-lead", "icp-workshop", "entry-workshops"],
  "source": "Blue Concierge",
  "customField": {
    "page": "workshops",
    "icp_type": "workshop"
  }
}
```

In `server.js` — ~15 regels:

```javascript
if (req.method === 'POST' && req.url === '/api/capture') {
  // Ontvang email + ICP tag + page
  // POST naar GHL API
  // Return bevestiging
}
```

---

## 9. GDPR (minimaal maar compliant)

### Wat nodig is

| Vereiste | Implementatie |
|----------|---------------|
| **Consent** | Widget toont consent-balk voor eerste bericht. Link naar DC privacybeleid. Geen data-opslag zonder consent. |
| **Wat we opslaan** | Alleen de email, in GHL. Niet lokaal op de server. Gespreksgeschiedenis is browser-side (sessionStorage) en verdwijnt bij tab-sluiten. |
| **Recht op verwijdering** | Email staat in GHL → verwijdering via GHL. Blue bewaart niks lokaal. |
| **Recht op inzage** | Via GHL — DC kan exporteren per contact. |
| **Retentie** | Geen lokale data = geen retentieprobleem. GHL heeft eigen retentie-instellingen. |

### Waarom dit werkt

Blue slaat geen gesprekken op. Geen database, geen logfiles met persoonsgegevens. De enige persoonlijke data (email) gaat direct naar GHL en staat nergens anders. Dat maakt GDPR simpel — GHL is de data processor, DC is de data controller.

De consent-tekst in de widget:

> "Door te chatten ga je akkoord met het [privacybeleid](https://denimcity.com/privacy) van Denim City. Ik sla je gesprek niet op — alleen je email als je die deelt."

---

## 10. Technische specificaties

### Stack

| Component | Technologie |
|-----------|-------------|
| Server | Node.js, vanilla `http` module (geen Express) |
| AI | Claude Haiku (`claude-haiku-4-5-20251001`) via Anthropic API |
| Widget | Vanilla JavaScript (~400 regels), gebaseerd op Concierge widget |
| CRM | GoHighLevel REST API |
| Hosting | Coolify op Hetzner |
| DNS/SSL | Cloudflare |

### Bestanden

```
blue/
├── PRD-blue.md              ← dit document
├── server.js                ← Node.js server (~200 regels)
│   ├── POST /api/chat       ← Claude proxy
│   ├── POST /api/capture    ← Email → GHL
│   ├── GET  /widget/blue.js ← Serveert de widget
│   └── GET  /               ← Health check
├── widget/
│   └── blue.js              ← Embeddable chat widget
├── context/
│   └── denim-kennis.txt     ← DC kennisbank (wordt in prompt geladen)
├── package.json
├── Dockerfile
└── .gitignore
```

### Environment variables

```
ANTHROPIC_API_KEY     # Verplicht — Claude API
GHL_API_KEY           # Verplicht — GoHighLevel API
GHL_LOCATION_ID       # Verplicht — GHL location voor DC
PORT                  # Optioneel — default 3000
```

### Server.js structuur

```javascript
// 1. Laad denim-kennis uit context/denim-kennis.txt bij startup
// 2. Bouw system prompt: Blue stem + denim-kennis + pagina-context + ICP-instructie
// 3. POST /api/chat → proxy naar Claude met system prompt + history
// 4. POST /api/capture → email + tags naar GHL API
// 5. GET /widget/blue.js → serveert de widget
```

### Widget (blue.js)

Gebaseerd op de Concierge widget (`concierge.js` uit het concierge-export).

**Aanpassingen t.o.v. Concierge widget:**
- Branding: Denim City kleuren, "Blue" naam, DC logo/icoon
- `pageId` wordt meegestuurd bij elk bericht
- Consent-tekst aangepast voor DC
- Email capture flow aangepast (geen "gate_message" systeem — Blue vraagt zelf natuurlijk om email)
- Geen session persistence naar server — alleen browser sessionStorage
- Tweetalig: detecteert taal uit eerste bericht

### System prompt structuur

```
Je bent Blue, de concierge van Denim City Amsterdam.

## Stem
{tone of voice regels}

## Pagina-context
{context voor de huidige pagina}

## ICP-herkenning
Stel in de eerste 2-3 exchanges vast wie er tegenover je zit.
Pas je toon, diepgang en aanbevelingen daarop aan.
{13 ICP-beschrijvingen met herkenning + gedrag}

## Lead capture
{wanneer en hoe om email vragen}

## Harde limieten
- Noem nooit specifieke prijzen
- Bevestig nooit voorraad of beschikbaarheid
- Handel nooit klachten of retouren af — verwijs naar klantenservice
- Neem nooit bestellingen aan
- Maak nooit lijstjes — praat, presenteer niet
- Max 3-4 zinnen per antwoord tenzij technische uitleg

## Taal
Detecteer automatisch of de bezoeker Nederlands of Engels spreekt. Schakel mee.

## Denim-kennis
{inhoud uit context/denim-kennis.txt}
```

---

## 11. Referentie-code

### Hergebruik uit bestaande projecten

| Bron | Wat | Waar |
|------|-----|------|
| **Growth Intel** | `server.js` — Claude API proxy patroon | `~/Desktop/Builds/growthintellonneke/growth-intel-deploy/server.js` |
| **Growth Intel** | `Dockerfile` + `package.json` | Zelfde map |
| **Concierge export** | `concierge.js` — embeddable widget | `~/Desktop/Builds/concierge-archive/widget/concierge.js` (of waar Peter het plaatst) |
| **Concierge export** | `gdpr.ts` — GDPR-referentie voor later | Zelfde map |

### Wat nieuw gebouwd moet worden

| Component | Omvang | Beschrijving |
|-----------|--------|-------------|
| System prompt | ~2000 woorden | Blue's stem, ICP-instructies, harde limieten |
| GHL-integratie | ~15 regels | POST email + tags naar GHL API |
| Widget aanpassingen | ~50 regels wijzigingen | Branding, pageId, consent-tekst |
| Denim-kennis | Content van DC team | Wordt in `context/denim-kennis.txt` gezet |

---

## 12. Deploy

### Stappen

1. GitHub repo aanmaken: `SuperStoriesAmsterdam/blue` (private)
2. Code bouwen (server.js + widget + prompt)
3. Denim-kennis invullen (wacht op content van Marjet)
4. Dockerfile + push naar GitHub
5. Coolify: nieuwe service, koppel repo, stel env vars in
6. Cloudflare: DNS record voor `blue.superstoriesamsterdam.com`
7. Widget `<script>` tag op DC website plaatsen

### Testen

- [ ] Widget laadt correct op een testpagina
- [ ] Consent-flow werkt
- [ ] Blue beantwoordt denim-vragen correct
- [ ] Blue detecteert ICP-type in 2-3 exchanges
- [ ] Email capture flow werkt
- [ ] GHL ontvangt contact met juiste tags en pipeline
- [ ] Nederlands en Engels werken beide
- [ ] Pagina-context verschilt per pageId
- [ ] Mobiel: widget gaat fullscreen onder 480px
- [ ] Blue weigert prijzen te noemen
- [ ] Blue weigert klachten af te handelen

---

## 13. Fasering

### Fase 1 — Blue zonder GHL (kan direct)
- Server + widget + prompt + denim-kennis
- Alles werkt behalve email capture gaat nergens heen
- **Doel:** bewijzen dat Blue goed praat en ICP-types herkent

### Fase 2 — GHL-koppeling (zodra API key er is)
- Email capture → GHL contact + tags + pipeline
- **Doel:** leads daadwerkelijk routeren

### Fase 3 — Content verrijking (doorlopend)
- Meer denim-kennis toevoegen naarmate DC team content aanlevert
- Pagina-contexten verfijnen op basis van echte bezoekersvragen
- ICP-herkenning tunen op basis van echte gesprekken

---

## 14. Wat Blue NIET is

- Geen multi-tenant platform — Blue is alleen voor Denim City
- Geen RAG — kennis past in de prompt
- Geen elders — één stem
- Geen geheugen — elke sessie is vers
- Geen admin dashboard — configuratie is in code
- Geen spraak-input — typen is genoeg voor een website-widget
- Geen Deepgram — niet nodig
- Geen React — vanilla JS widget
- Geen database — stateless server

---

## 15. Open punten

- [ ] GHL API key en location ID van DC verkrijgen
- [ ] Denim-kennis content verzamelen bij Marjet / DC team
- [ ] DC privacybeleid URL bevestigen
- [ ] Exacte pagina-structuur van DC website inventariseren (welke pagina's, welke pageIds)
- [ ] Kleurenpalet voor Blue widget afstemmen op DC branding
- [ ] Testen of Haiku voldoende is of dat Sonnet nodig is voor ICP-detectie kwaliteit

---

## 16. Instructie aan Claude Code

Voordat je begint te bouwen:

1. Lees dit document volledig
2. Lees `~/Desktop/Builds/growthintellonneke/growth-intel-deploy/server.js` — dit is het server-patroon
3. Lees de Concierge widget code (waar Peter die ook heeft neergezet) — dit is het widget-patroon
4. Beantwoord deze vragen voordat je code schrijft:
   - Hoe groot is de denim-kennisbank in tokens? Past het in Claude Haiku's context?
   - Hoe stuurt de widget pageId mee en hoe verwerkt de server dat in het system prompt?
   - Hoe werkt de email capture flow in de widget? (geen apart endpoint, of wel?)
   - Waar zit de ICP-classificatie — in het system prompt of in een aparte call?
   - Hoe detecteert Blue de taal van de bezoeker?

---

*SuperStories BV — April 2026 — Blue PRD v1.0*
