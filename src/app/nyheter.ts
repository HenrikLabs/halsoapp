/**
 * Vad är nytt, per version. Den senaste överst. Ny post vid varje fas eller justering
 * (och höj versionen i package.json). Kort och på enkel svenska.
 */
export interface Nyhet {
  version: string
  /** YYYY-MM-DD. */
  datum: string
  punkter: string[]
}

export const NYHETER: readonly Nyhet[] = [
  {
    version: '0.16.0',
    datum: '2026-12-18',
    punkter: [
      'Kopiera förra veckan skapar inga dubbla rätter längre, inte heller om du trycker två gånger. Inköpslistan blir densamma.',
      'Dagar som inte kunde fyllas, till exempel matlådor från söndagen före, står i kvittot: ”Saknar mat: mån 21 dec (middag)”.',
      'Vecka har knappen Inköpslista för den vecka du tittar på. Listan säger vilken period den gäller, och du väljer själv om den ska bli din aktiva lista.',
      'En avbockad vara kommer tillbaka om det behövs mer, med till exempel ”Behovet har ökat med 300 g”. Förra veckans bock gäller inte nästa veckas inköp.',
    ],
  },
  {
    version: '0.15.0',
    datum: '2026-12-17',
    punkter: [
      'Antalet portioner du väljer på receptet följer med till Planera. Väljer du 6 i stället för 4 räknar inköpslistan 900 g i stället för 600 g. Receptet ändras inte, nästa gång visar det 4 igen.',
      'Kokläget: en ingrediens som används i flera steg visas som ”Totalt i receptet”, i stället för hela mängden i varje steg.',
      'Mängder i stegtexten gäller grundreceptet. När du har ändrat antalet portioner står det under steget.',
      'Kokläget visar rätt ingredienser i steget: ”tomat” tar inte längre med både tomatpuré och krossade tomater.',
    ],
  },
  {
    version: '0.14.0',
    datum: '2026-12-17',
    punkter: [
      'Pass på en kommande dag planeras i stället för att sparas som gjorda. Bladet visar vilket datum det gäller, och Klar går att trycka först på passets dag.',
      'Pass som tidigare markerats som klara innan dagen kom ändras inte, men visas med ”granska”. Under Aktivitet finns en lista med dem.',
      'Insikter: förbränningen och takten får alltid ett rimligt intervall, även när vikten och maten är exakt likadana flera veckor i rad.',
      'Idag: en registrerad måltid utan näring visas som till exempel ”Lunch registrerad. Näring okänd.” i stället för ”inget ätet”.',
      'Mätare utan mål visas inte längre. Utan stegmål såg 1 000 och 10 000 steg likadana ut.',
    ],
  },
  {
    version: '0.13.0',
    datum: '2026-12-17',
    punkter: [
      'Säkerhetskopia: en kopia som saknar en del, till exempel alla recept, går inte längre att återställa. Appen säger vad som saknas och ändrar ingenting.',
      'Innan du återställer ser du hur många poster du har nu och hur många kopian har, och vad som blir färre eller försvinner.',
      'Under Lagring kan varje ögonblicksbild sparas som säkerhetskopia.',
      'Byter du mellan Med bilder och Utan bilder skapas filen på nytt, och beskedet säger vad filen innehåller och hur stor den är.',
      'Lägg till bilder: bara säkra träffar till recept utan bild är förvalda. Ska en bild ersätta en befintlig ser du den gamla bredvid och bockar i själv.',
    ],
  },
  {
    version: '0.12.0',
    datum: '2026-12-15',
    punkter: [
      'Rättelser efter granskningen. Viktigast: appen startar nu även när den uppdateras flera versioner på en gång.',
      'Går appen ändå inte att starta finns knappen Spara en kopia av min data, som sparar en vanlig säkerhetskopia.',
      'Säkerhetskopia: välj Med bilder eller Utan bilder och se storleken innan du delar. Utan bilder behålls telefonens bilder vid återställning.',
      'Lagring visar appens egna kopior (ögonblicksbilder). De tas bort 30 dagar efter en lyckad uppdatering, men den senaste sparas alltid.',
      'Förslag räknas om mot ditt nuvarande mål när du godkänner dem. Golvet för energimålet är lägst 1 500 kcal.',
      'All näring från måltider visas med ≈, i Vecka, veckorapporten, Idag och Insikter.',
      'Import: vikt under 30 eller över 300 kg tas inte in, och samma gräns gäller i morgonregistreringen. Text utanför kodblock läses också.',
      'Inköpslistan visar 1 kg i stället för 1 000 g, ”1,25 l” och avrundar styck uppåt (½ st i stället för ¼ st).',
      'Registrera morgonen visas alltid när dagens vikt saknas. Vecka och menyn får plats på smala skärmar och med stor text.',
    ],
  },
  {
    version: '0.11.0',
    datum: '2026-12-14',
    punkter: [
      'Recept: överst finns sök och Filter, och en rad med Snabbt, Proteinrikt, Meal prep och Helgmat. Valda filter visas som små knappar med ×.',
      'Favoriterna visas som två bildkort och kategorierna som runda bilder i fyra kolumner. Ett tryck på en kategori visar dess recept.',
      'Varje recept visar ≈ kcal, ≈ protein, tid och betyg. Saknas ett värde står det –.',
      'Filter har de vanligaste valen överst. Taggar har ett eget ark, och resten ligger under Mer.',
      'Taggarna är nu Vardag, Helg, Meal prep och Frysvänligt. Importen varnar för andra taggar men tar ändå in receptet.',
      'Recept utan foto visar en teckning för sin kategori, även på Laga-raden i Vecka. Gratäng har fått en egen.',
      'Receptet: Planera och Börja laga ligger alltid längst ner. Kategori, taggar, provlagat och anpassat finns under Bra att veta.',
      'Foton är bara lite dämpade i mörkt läge. Målvikt under Vikt leder till inställningen om inget mål är satt.',
    ],
  },
  {
    version: '0.10.0',
    datum: '2026-12-14',
    punkter: [
      'Nytt utseende: nya typsnitt för rubriker och stora tal, rundare rutor och nya färger i ljust och mörkt läge. Allt fungerar som förut.',
      'Idag: uppgifterna med tid, till exempel att ta fram något ur frysen, står direkt under översta rutan. Under dem visar fyra rutor energi, steg, nästa måltid och dagens pass.',
      'Energi visas som en rund mätare. Proteinet står under med lika stort tal.',
      'Morgonregistreringen: Spara syns även när tangentbordet är uppe. Menyn längst ner göms medan du skriver.',
      'Vecka: remsan visar kcal bara för dagar som har varit och för i dag. Handla är tätare, och Lägg till vara täcker aldrig sista raden.',
      'Förbränningen avrundas till närmaste 50 kcal, eftersom den är en uppskattning.',
      'Telefonen vibrerar kort när du bockar av eller sparar morgonen. Med Ta bort animationer påslaget vibrerar den inte och talen glider inte.',
    ],
  },
  {
    version: '0.9.0',
    datum: '2026-12-14',
    punkter: [
      'Recept har nya uppgifter: källa, vem som skrev originalet, länk till originalet, näringskälla, vad som är anpassat, kategori och bildfil. Gamla källor delas upp automatiskt.',
      'Näringsstatus: uppskattat, beräknat eller kontrollerat. Provlagat visar hur många gånger du har lagat receptet. Båda går att filtrera på.',
      'Lägg till bilder hittar först receptet vars bildfil har samma namn, sedan på receptets namn.',
      'När ett recept ersätts vid import står det hur många planerade måltider som får de nya värdena. Lagade och ätna måltider ändras aldrig. Bild, betyg, favorit och anteckningar finns kvar.',
      'AI-instruktionen beskriver alla nya fält och hur ingredienserna ska heta.',
    ],
  },
  {
    version: '0.8.1',
    datum: '2026-12-11',
    punkter: [
      'Aktivitet visar ett förslag i taget, som Insikter. Nästa förslag visas när du har svarat på det första.',
    ],
  },
  {
    version: '0.8.0',
    datum: '2026-12-11',
    punkter: [
      'Ny form i hela appen: det viktigaste står överst som ett stort tal eller en rubrik, sedan nyckeltal, mätare och rader. Mer sällan använda delar ligger ett tryck in.',
      'Idag: God morgon-kortet före registreringen, mätare för energi och protein, och + Lägg till för extra, alkohol, mellanmål, aktivitet, laga och markera dag.',
      'Vecka: en remsa med veckans dagar överst. Dagar som varit fälls ihop. Plus i varje dagrubrik.',
      'Handla: hur mycket som är kvar överst, Lägg till vara syns alltid och avbockade varor glider ner till I korgen med Ångra.',
      'Recept: Planera och Börja laga längst ner, övrigt i menyn ⋮. Kokläget i samma stil.',
      'Utveckling: Vikt, Aktivitet och Mått med stort tal och graf, Vanor med fyra veckor per vana.',
      'Inställningar som grupperade rader. Varje mål ändras i ett eget ark. Säkerhetskopian flyttar upp överst efter 7 dagar.',
    ],
  },
  {
    version: '0.7.1',
    datum: '2026-12-10',
    punkter: [
      'Platå visas tidigare – efter cirka 3 veckor i stället för 5–6. Den räknas nu på de enskilda vägningarna, och en enstaka avvikande vägning påverkar inte.',
    ],
  },
  {
    version: '0.7.0',
    datum: '2026-12-10',
    punkter: [
      'Ny flik Insikter under Utveckling: takt, uppskattad förbränning, förväntat band i viktgrafen, platå, prognos och observationer.',
      'När det finns för lite data visar Insikter vad som samlas in och ungefär när varje insikt blir tillgänglig.',
      'Förslag i söndagsgenomgången, högst ett var 14:e dag: godkänn, avböj eller påminn nästa vecka. Godkända ändringar följs upp efter tre veckor.',
      'Stabilisering: när målvikten är nådd kan energin trappas upp stegvis mot förbränningen.',
      'Milstolpar, och avsnittet Insikter i veckorapporten.',
      'Inställningar → Mål: programtyp, målvikt, golv för energimålet och kön, födelseår och längd.',
      'Tydligare uppdatering: ”Uppdaterar …”, besked efter omstarten och den här listan. Under Inställningar går det alltid att uppdatera.',
    ],
  },
]

/** Nyheterna för en version, eller null. */
export function nyheterFor(version: string, lista: readonly Nyhet[] = NYHETER): Nyhet | null {
  return lista.find((n) => n.version === version) ?? null
}
