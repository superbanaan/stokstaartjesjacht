import { EXTRA_ANIMAL_PROFILES } from './extraAnimals';

export type AnimalHabitat =
  | 'Alle'
  | 'Savanne'
  | 'Sneeuw & Pool'
  | 'Bos & Berg'
  | 'Woestijn'
  | 'Water & Kust';

export interface AnimalProfile {
  id: string;
  name: string;
  latinName: string;
  category: Exclude<AnimalHabitat, 'Alle'>;
  habitat: string;
  diet: string;
  speed: string;
  lifespan: string;
  weight: string;
  status: string;
  summary: string;
  facts: string[];
}

export interface QuickAnimalFact {
  animalId: string;
  animal: string;
  category: Exclude<AnimalHabitat, 'Alle'>;
  title: string;
  fact: string;
}

export const HABITAT_CATEGORIES: AnimalHabitat[] = [
  'Alle',
  'Savanne',
  'Sneeuw & Pool',
  'Bos & Berg',
  'Woestijn',
  'Water & Kust',
];

export const BASE_ANIMAL_PROFILES: AnimalProfile[] = [
  {
    id: 'stokstaartje',
    name: 'Stokstaartje',
    latinName: 'Suricata suricatta',
    category: 'Savanne',
    habitat: 'Kalahari en droge vlaktes van zuidelijk Afrika',
    diet: 'Insecten, schorpioenen, spinnen en kleine hagedissen',
    speed: '32 km/u',
    lifespan: '6–10 jaar (in opvang tot 14 jaar)',
    weight: '0,6–0,9 kg',
    status: 'Niet bedreigd',
    summary:
      'Stokstaartjes leven in hechte groepen van soms wel 30 dieren onder de grond. Eén dier staat regelmatig rechtop op de uitkijk en waarschuwt met verschillende alarmroepen voor gevaar uit de lucht of over de grond.',
    facts: [
      'Donkere ringen rond hun ogen helpen schittering van de felle zon te verminderen.',
      'Ze zijn veel minder gevoelig voor het gif van schorpioenen en leren jongen stap voor stap jagen.',
      'Een uitkijkpost gebruikt andere alarmgeluiden voor een roofvogel dan voor een jakhals of slang.',
    ],
  },
  {
    id: 'rendier',
    name: 'Rendier',
    latinName: 'Rangifer tarandus',
    category: 'Sneeuw & Pool',
    habitat: 'Toendra en naaldbossen van het hoge noorden',
    diet: 'Korstmos (rendiermos), grassen, bladeren en knoppen',
    speed: '80 km/u',
    lifespan: '10–15 jaar',
    weight: '80–180 kg',
    status: 'Kwetsbaar',
    summary:
      'Rendieren zijn gebouwd voor ijzige winters. Hun holle haren houden warmte vast en hun brede hoeven geven extra grip in sneeuw, zodat ze grote afstanden door diepe sneeuw kunnen trekken.',
    facts: [
      'Rendieren zijn de enige hertachtigen waarbij zowel mannetjes als de meeste vrouwtjes een gewei dragen.',
      'In de winter kleurt de lichtreflecterende laag in hun ogen van goudgeel naar diepblauw om beter in het donker te zien.',
      'Tijdens het lopen maken de pezen in hun poten een zacht klikgeluid, waardoor de kudde elkaar ook in mist hoort.',
    ],
  },
  {
    id: 'jaguar',
    name: 'Jaguar',
    latinName: 'Panthera onca',
    category: 'Bos & Berg',
    habitat: 'Regenwouden, moerassen en rivieroevers in Zuid- en Midden-Amerika',
    diet: 'Capybara’s, kaaimannen, schildpadden, herten en vissen',
    speed: '80 km/u (korte sprint)',
    lifespan: '12–15 jaar',
    weight: '55–110 kg',
    status: 'Gevoelig',
    summary:
      'De jaguar is de grootste katachtige van Amerika en een verrassend sterke zwemmer. In tegenstelling tot veel andere katten zoekt hij het water juist graag op om af te koelen of te jagen.',
    facts: [
      'In verhouding tot zijn lichaam heeft de jaguar de sterkste beet van alle grote katachtigen.',
      'Elke vacht heeft een uniek patroon van rozetten met stippen erin, net als een vingerafdruk.',
      'Sommige jaguars zijn bijna helemaal zwart, maar in fel zonlicht zie je de vlekken nog steeds.',
    ],
  },
  {
    id: 'woestijnvos',
    name: 'Woestijnvos (Fennek)',
    latinName: 'Vulpes zerda',
    category: 'Woestijn',
    habitat: 'Zandduinen van de Sahara in Noord-Afrika',
    diet: 'Insecten, knaagdieren, eieren, bessen en wortels',
    speed: '32 km/u',
    lifespan: '10–14 jaar',
    weight: '0,8–1,5 kg',
    status: 'Niet bedreigd',
    summary:
      'Met zijn enorme oren is de fennek de kleinste vos ter wereld. Die oren vangen niet alleen het zachtste geritsel onder het zand op, maar helpen ook om lichaamswarmte kwijt te raken.',
    facts: [
      'Zijn oren kunnen tot 15 centimeter lang worden — opvallend groot voor zo’n klein vosje.',
      'Zijn poten zijn bedekt met dikke haren zodat hij zich niet snel verbrandt op heet zand.',
      'Hij haalt bijna al zijn vocht uit zijn eten en kan heel lang zonder open drinkwater.',
    ],
  },
  {
    id: 'sneeuwluipaard',
    name: 'Sneeuwluipaard',
    latinName: 'Panthera uncia',
    category: 'Sneeuw & Pool',
    habitat: 'Hoge bergketens van Centraal-Azië en de Himalaya',
    diet: 'Bergschapen, steenbokken, marmotten en vogels',
    speed: '65 km/u (korte sprint)',
    lifespan: '10–12 jaar (in opvang tot 21 jaar)',
    weight: '22–55 kg',
    status: 'Kwetsbaar',
    summary:
      'De sneeuwluipaard wordt vaak de “geest van de bergen” genoemd omdat zijn grijswitte vacht bijna onzichtbaar is tussen rotsen en sneeuw. Hij leeft op hoogtes waar maar weinig andere grote roofdieren overleven.',
    facts: [
      'Zijn staart is bijna even lang als zijn lichaam en gebruikt hij bij het slapen als warme sjaal om zijn neus.',
      'Hij kan in één krachtige sprong tot wel 15 meter ver over diepe rotskloven springen.',
      'In tegenstelling tot leeuwen en tijgers kan een sneeuwluipaard niet brullen.',
    ],
  },
  {
    id: 'leeuw',
    name: 'Leeuw',
    latinName: 'Panthera leo',
    category: 'Savanne',
    habitat: 'Open graslanden en savannes van Afrika (en klein deel van India)',
    diet: 'Gnoes, zebra’s, buffels en antilopen',
    speed: '80 km/u (korte sprint)',
    lifespan: '10–14 jaar',
    weight: '120–250 kg',
    status: 'Kwetsbaar',
    summary:
      'Leeuwen zijn de enige echte groepsdieren onder de grote katachtigen. Ze leven in troepen waar de vrouwtjes meestal samen jagen en de mannetjes het territorium beschermen.',
    facts: [
      'Het gebrul van een leeuw is onder rustige omstandigheden tot 8 kilometer ver te horen.',
      'Een leeuw slaapt of rust gemiddeld 16 tot 20 uur per dag om energie te sparen.',
      'De manen van een mannetje beschermen zijn nek tijdens gevechten en laten zien dat hij gezond is.',
    ],
  },
  {
    id: 'zeeotter',
    name: 'Zeeotter',
    latinName: 'Enhydra lutris',
    category: 'Water & Kust',
    habitat: 'Kelpwouden langs de kust van de noordelijke Stille Oceaan',
    diet: 'Zee-egels, krabben, mosselen en slakken',
    speed: '9 km/u (zwemmend)',
    lifespan: '15–20 jaar',
    weight: '22–45 kg',
    status: 'Bedreigd',
    summary:
      'Zeeotters brengen bijna hun hele leven drijvend op hun rug door. Ze zijn een van de weinige zoogdieren die gereedschap gebruiken: ze leggen een steen op hun buik om harde schelpen open te tikken.',
    facts: [
      'Tijdens het slapen houden zeeotters elkaars pootjes vast zodat ze niet wegdrijven.',
      'Hun vacht is de dichtste van alle dieren, met tot wel 150.000 haren per vierkante centimeter.',
      'Onder hun voorpoot hebben ze een los huidzakje waarin ze hun favoriete steen en eten bewaren.',
    ],
  },
  {
    id: 'dromedaris',
    name: 'Dromedaris',
    latinName: 'Camelus dromedarius',
    category: 'Woestijn',
    habitat: 'Woestijnen en steppen van Noord-Afrika en het Midden-Oosten',
    diet: 'Dorre grassen, takjes, doornstruiken en zoute planten',
    speed: '65 km/u (korte sprint)',
    lifespan: '25–40 jaar',
    weight: '400–600 kg',
    status: 'Gedomesticeerd',
    summary:
      'Een dromedaris heeft één bult en is een meester in overleven bij extreme hitte en droogte. Zijn neusgaten kan hij tijdens zandstormen helemaal dichtklappen.',
    facts: [
      'In zijn bult zit geen water opgeslagen, maar vet dat energie geeft als er weinig eten is.',
      'Een dorstige dromedaris kan in ongeveer 10 minuten meer dan 100 liter water drinken.',
      'Zijn dubbele wimpers en extra transparante ooglid houden opwaaiend zand uit zijn ogen.',
    ],
  },
  {
    id: 'wolf',
    name: 'Grijze wolf',
    latinName: 'Canis lupus',
    category: 'Bos & Berg',
    habitat: 'Bossen, bergen en vlaktes in Europa, Azië en Noord-Amerika',
    diet: 'Herten, wilde zwijnen, bevers en kleine zoogdieren',
    speed: '60 km/u (korte sprint)',
    lifespan: '6–10 jaar (in het wild)',
    weight: '30–60 kg',
    status: 'Niet bedreigd',
    summary:
      'Wolven zijn slimme familiedieren die in roedels leven en nauw samenwerken. Met huilen, lichaamstaal en geursporen houden ze contact over grote afstanden.',
    facts: [
      'Elke wolf heeft een eigen klank en toon in zijn gehuil, zodat de roedel hoort wie er roept.',
      'Een wolvenroedel kan op één dag gemakkelijk 30 tot 50 kilometer afleggen op zoek naar voedsel.',
      'De reukzin van een wolf is ruim 100 keer sterker dan die van een mens.',
    ],
  },
  {
    id: 'pinguin',
    name: 'Keizerspinguïn',
    latinName: 'Aptenodytes forsteri',
    category: 'Sneeuw & Pool',
    habitat: 'Pak- en zee-ijs rond Antarctica',
    diet: 'Vis, inktvis en krill',
    speed: '12–15 km/u (onder water)',
    lifespan: '15–20 jaar',
    weight: '22–45 kg',
    status: 'Gevoelig',
    summary:
      'De keizerspinguïn is de grootste pinguïn ter wereld en overleeft de koudste winter op aarde door dicht bij elkaar in grote groepen te staan en telkens van buiten naar binnen te schuiven.',
    facts: [
      'Hij kan dieper dan 500 meter duiken (gemeten tot 565 meter) en ruim 20 minuten zijn adem inhouden.',
      'De vader houdt het ei wekenlang op zijn voeten onder een warme huidplooi om het tegen ijs te beschermen.',
      'Aan land glijden ze op hun buik over de sneeuw om sneller en met minder energie vooruit te komen.',
    ],
  },
  {
    id: 'olifant',
    name: 'Afrikaanse savanneolifant',
    latinName: 'Loxodonta africana',
    category: 'Savanne',
    habitat: 'Savannes en graslanden van Afrika',
    diet: 'Gras, bladeren, boomschors, vruchten en wortels',
    speed: '40 km/u (korte sprint)',
    lifespan: '60–70 jaar',
    weight: '4.000–6.000 kg',
    status: 'Bedreigd',
    summary:
      'Olifanten zijn de grootste landdieren op aarde en staan bekend om hun sterke geheugen en familiebanden. Een ervaren vrouwtje (de matriarch) leidt de kudde naar waterplekken.',
    facts: [
      'In de slurf van een olifant zitten naar schatting meer dan 40.000 spieren — en geen enkel bot.',
      'Ze kunnen via hun poten lage trillingen in de grond opvangen van kilometers ver.',
      'Hun grote oren bevatten veel bloedvaatjes en werken als koelwaaiers in de hitte.',
    ],
  },
  {
    id: 'flamingo',
    name: 'Flamingo',
    latinName: 'Phoenicopterus roseus',
    category: 'Water & Kust',
    habitat: 'Ondiepe zoute meren en lagunes',
    diet: 'Algen, kleine garnaaltjes en micro-organismen',
    speed: '55–60 km/u (in de vlucht)',
    lifespan: '20–30 jaar (in opvang ouder)',
    weight: '2,5–4 kg',
    status: 'Niet bedreigd',
    summary:
      'Flamingo’s filteren hun eten ondersteboven met een slim gevormde snavel. Ze worden grijswit geboren en krijgen hun beroemde kleur pas later door wat ze eten.',
    facts: [
      'Flamingo’s krijgen hun roze-oranje kleur door carotenoïden in algen en kleine garnaaltjes.',
      'Ze rusten vaak op één poot omdat hun gewrichten zo weinig spierkracht nodig hebben om te blijven staan.',
      'Het gewricht dat achteruit lijkt te buigen als een knie, is bij vogels eigenlijk hun enkel.',
    ],
  },
];

export const LAND_AIR_CATEGORIES: ReadonlyArray<Exclude<AnimalHabitat, 'Alle'>> = [
  'Savanne',
  'Bos & Berg',
  'Woestijn',
];

export const WATER_COLD_CATEGORIES: ReadonlyArray<Exclude<AnimalHabitat, 'Alle'>> = [
  'Sneeuw & Pool',
  'Water & Kust',
];

// Alle 50 geverifieerde dieren (25 Land & Lucht + 25 Kou, Water & Kust)
export const ANIMAL_PROFILES: AnimalProfile[] = [
  ...BASE_ANIMAL_PROFILES,
  ...EXTRA_ANIMAL_PROFILES,
];

export const ANIMAL_LIST_LAND: AnimalProfile[] = ANIMAL_PROFILES.filter((animal) =>
  LAND_AIR_CATEGORIES.includes(animal.category),
);

export const ANIMAL_LIST_WATER_COLD: AnimalProfile[] = ANIMAL_PROFILES.filter((animal) =>
  WATER_COLD_CATEGORIES.includes(animal.category),
);

// Extra geverifieerde weetjes die exclusief verschijnen zodra een bezoeker is ingelogd
export const MEMBER_BONUS_FACTS: QuickAnimalFact[] = [
  {
    animalId: 'leeuw',
    animal: 'Leeuw',
    category: 'Savanne',
    title: 'Gebrul tot 8 kilometer ver',
    fact: 'Een leeuw kan zo hard brullen dat het geluid op een stille nacht tot ongeveer 8 kilometer verderop te horen is. Zo markeert de troep zijn leefgebied zonder direct te vechten.',
  },
  {
    animalId: 'olifant',
    animal: 'Afrikaanse savanneolifant',
    category: 'Savanne',
    title: 'Luisteren met de voeten',
    fact: 'Olifanten sturen lage bromgeluiden (infrageluid) de grond in en voelen die trillingen via gevoelige kussens in hun poten. Zo waarschuwen ze andere kuddes op kilometers afstand.',
  },
  {
    animalId: 'flamingo',
    animal: 'Flamingo',
    category: 'Water & Kust',
    title: 'Een enkel als knie',
    fact: 'De “knie” die je bij een flamingo achteruit ziet buigen is helemaal geen knie, maar zijn enkel. De echte knie zit hoger en verstopt onder de veren.',
  },
  {
    animalId: 'sneeuwluipaard',
    animal: 'Sneeuwluipaard',
    category: 'Sneeuw & Pool',
    title: 'Een staart als warme sjaal',
    fact: 'De dikke staart van een sneeuwluipaard helpt bij het balanceren op smalle rotsen én dient als deken om neus en bek tegen de vrieskou te beschermen tijdens het slapen.',
  },
  {
    animalId: 'wolf',
    animal: 'Grijze wolf',
    category: 'Bos & Berg',
    title: 'Neus 100× sterker',
    fact: 'Wolven ruiken ruim honderd keer beter dan mensen. Daarmee vinden ze een prooidier, maar ze lezen ook geursporen om precies te weten welke andere wolven in de buurt zijn geweest.',
  },
  {
    animalId: 'dromedaris',
    animal: 'Dromedaris',
    category: 'Woestijn',
    title: 'Vetbult, geen watertank',
    fact: 'In de bult van een dromedaris zit vet opgeslagen, geen water. Bij voedselschaarste zet zijn lichaam dat vet om in energie, en tijdens een storm klapt hij zijn neusgaten helemaal dicht.',
  },
];
