# Stadig

En personlig app för mat, matlagning, träning och hälsa. Appen körs i Chrome på Android och fungerar utan internet.

**Din data finns bara i din telefon.** Ingen inloggning, ingen molntjänst. Därför är säkerhetskopian viktig – se nedan.

Adress: **https://henriklabs.github.io/halsoapp/**

---

## Installera på telefonen

1. Öppna **Chrome** på telefonen.
2. Gå till **https://henriklabs.github.io/halsoapp/**
3. Tryck på **⋮** (tre prickar) uppe till höger.
4. Tryck **Installera app** (eller **Lägg till på startskärmen**).
5. Tryck **Installera**.
6. Starta appen från ikonen **Stadig** på hemskärmen.

Första gången du startar appen kan du fylla i profil och ditt första program, eller hoppa över.

Tips: Gå in i **Inställningar** (kugghjulet på Idag) och tryck **Be om beständig lagring** om det står ”Av”. Då rensar Chrome inte appens data när telefonen får ont om utrymme.

## Uppdatera

Appen uppdateras automatiskt i bakgrunden när en ny version har publicerats.

1. När en ny version finns visas **Ny version finns** längst ner.
2. Tryck **Uppdatera**. Appen laddas om med den nya versionen.
3. Vill du vänta, tryck **Senare**. Du får frågan igen nästa gång.

Din data ligger kvar vid uppdateringar. Om databasen behöver ändras sparar appen först en kopia av all data i telefonen.

Versionsnumret står längst ner i **Inställningar**.

## Säkerhetskopiera

Gör det en gång i veckan, till exempel på söndagar.

1. Öppna appen och tryck på **kugghjulet** uppe till höger på Idag.
2. Tryck **Spara säkerhetskopia**.
3. Delningsmenyn öppnas. Välj **Drive** (Google Drive) och tryck **Spara**.
4. Om delningsmenyn inte öppnas visas knappen **Dela nu**. Tryck på den. Du kan också välja **Ladda ner i stället**.

Filen heter till exempel `stadig-2027-01-10.backup.txt`. Den slutar på `.txt` eftersom Chrome på Android inte kan dela `.json`-filer. Innehållet är detsamma. Äldre kopior som slutar på `.backup.json` går fortfarande att återställa.

I Inställningar ser du hur länge sedan den senaste säkerhetskopian sparades. Är det mer än en vecka sedan visas en påminnelse längst ner på Idag.

**Viktigt:** Om du rensar webbplatsdata för appen i Chrome, avinstallerar appen eller byter telefon försvinner all data. Bara en säkerhetskopia kan få tillbaka den.

## Registrera morgonen

1. Tryck **Registrera morgonen** på Idag.
2. Skriv vikten och tryck **Nästa** på tangentbordet.
3. Skriv gårdagens steg och tryck **Spara**.

Vikten sparas på dagens datum. Stegen sparas på **gårdagens** datum, eftersom de gäller i går. Tomma fält sparas som okända, aldrig som noll. Har du missat en morgon: gå till **Utveckling → Vikt**, tryck på veckan och sedan på dagen.

## Recept

- **Sök och filtrera:** skriv i sökfältet (namn, ingrediens eller tagg). **Filter** sorterar på betyg, protein, tid och kcal.
- **Laga:** öppna ett recept, välj antal portioner med **−** och **+**, tryck **Börja laga**. Tryck på höger halva av skärmen för nästa steg.
- **Nytt recept:** tryck **+** uppe till höger → **Nytt recept**.
- **Exempelrecepten** är märkta *Exempel* och tas bort med **Ta bort exempelrecepten**.

## Planera veckan

- **Laga ett recept:** **Vecka → + → Laga ett recept.** Välj recept, dag och antal portioner. Appen föreslår vilka middagar portionerna räcker till och hur många som fryses. Ändra om du vill och tryck **Godkänn**.
- **Fylla en måltid:** tryck på en tom rad (frukost, lunch, middag) och välj en portion, en standardmåltid, matsal, äts ute eller okänt.
- **Ändra en måltid:** tryck på den. Där finns **Åt något annat**, **Byt**, **Flytta** och **Ta bort**.
- **Snabbt:** **Kopiera förra veckan** och **Fyll i standardmåltider** finns under **+** i Vecka. Standardfrukost och matsalsdagar väljer du i **Inställningar → Mat**.
- **Kyl och frys:** **Vecka → Kyl och frys** visar portionerna. Tryck på en portion för att flytta den, äta den i dag, slänga den eller ta bort den.
- **Ångra:** efter varje ändring visas **Ångra** en stund längst ner.

På **Idag** ser du vad som ska göras (ta fram ur frysen, laga, ät eller frys) och dagens mat. Svarar du **Ja** på ”Följde du kostplanen i går?” räknas gårdagens planerade måltider som uppätna.

## Handla

**Handla** visar ingredienserna för det som ska lagas från i dag till och med nästa söndag, sorterade i butikens ordning. Samma vara från flera recept blir en rad.

- Tryck på en vara när den ligger i korgen. Tryck igen för att ångra.
- **⋮ → Markera det som finns hemma** innan du går och handlar.
- **Lägg till vara** för sådant som inte står i något recept.
- **⋮ → Börja om** inför nästa handling.
- Ordningen på kategorierna, basvaror och varor du köper varje vecka ändrar du i **Inställningar → Inköp**.

Listan finns i telefonen och fungerar utan nät.

## Söndagsgenomgången

På söndagar visas **Söndagsgenomgång – Starta** överst på Idag. Den tar cirka 10 minuter och har fem steg:

1. **Veckan som gått** – målen, vikt, steg, mat och vad som saknas.
2. **Rapport till coachen** – skriv gärna en rad om veckan och dina frågor. Tryck **Dela** och välj din AI-coach, eller **Kopiera** och klistra in.
3. **Planera nästa vecka** – kopiera veckan som gått, importera coachens svar eller planera själv.
4. **Inköpslista** – markera det som finns hemma.
5. **Säkerhetskopia** – spara till Google Drive. Tryck sedan **Klar**.

Tryck **Pausa** för att avbryta. Idag visar då **Fortsätt**. När du är i Vecka, Handla eller Importera leder raden överst tillbaka.

Rapporten för vilken vecka som helst finns också under **Vecka → Veckorapport**.

## Mål för energi och protein

**Kugghjulet → Mål.** Skriv energi i kcal per dag och protein i gram per dag. Fyll i både *från* och *till* för ett intervall, bara *från* för ”minst” eller bara *till* för ”högst”. Målen står överst i veckorapporten. Där jämförs bara dagar där alla måltider är bekräftade och har näring.

## Exportera historiken

**Kugghjulet → Exportera historik (CSV).** Du får en fil med en rad per dag (vikt, trend, steg, sömn, näring m.m.) och, om du har mätt, en fil med kroppsmått. Filerna öppnas i Excel eller Google Kalkylark. Tomma celler betyder att värdet saknas.

## Importera recept från AI-coachen

1. **Recept → + → Kopiera instruktion till AI-coach.** Klistra in hos coachen och fyll i dina preferenser där.
2. Be coachen om recept. Kopiera hela svaret.
3. **Recept → + → Importera recept → Klistra in och granska.**
4. Kontrollera listan och tryck **Importera**.

Finns ett recept redan väljer du **Hoppa över**, **Ersätt** eller **Kopia**. Du kan också välja en eller flera filer.

En **veckomeny** från coachen importeras på samma sätt (eller via **Vecka → + → Importera veckomeny**). Nya recept i menyn importeras först, sedan menyn. Finns det redan en planerad måltid väljer du **Behåll befintliga** eller **Ersätt**.

## Bilder på recept

- **En bild:** öppna receptet → **Lägg till bild** → välj i galleriet → **Spara bild**.
- **Många bilder:** **Recept → + → Lägg till bilder** och välj flera. Döp gärna filerna efter recepten, t.ex. `kycklinggratang.jpg`. Kontrollera matchningen och tryck **Spara**.

Bilderna görs små (cirka 50 kB), sparas bara i telefonen och följer med i säkerhetskopian.

## Importera en gammal logg

Har du loggat vikt och steg någon annanstans? Öppna **Inställningar → Importera** och klistra in en rad per dag:

```
datum;vikt;steg
2027-01-05;80,4;6500
2027-01-06;;7200
```

Du ser vad som läggs till innan något sparas. Värden som redan finns skrivs bara över om du bockar i det.

## Återställa

1. Öppna **Inställningar** och tryck **Återställ från fil**.
2. Välj säkerhetskopian (t.ex. från Drive).
3. Appen visar vad filen innehåller: datum och antal poster.
4. Tryck **Ersätt min data** för att återställa, eller **Avbryt**.
5. Tryck **Starta om appen**.

Inget ersätts utan att du har tryckt **Ersätt min data**. En kopia av den data som fanns innan sparas först i telefonen.

---

## För utveckling

Se `CLAUDE.md` (regler och kommandon), `PRODUKTBRIEF.md` (vision) och `FASER.md` (byggordning).
