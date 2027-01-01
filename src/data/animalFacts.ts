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
  animal: string;
  category: Exclude<AnimalHabitat, 'Alle'>;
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

export const ANIMAL_PROFILES: AnimalProfile[] = [
  {
    id: 'stokstaartje',
    name: 'Stokstaartje',
    latinName: 'Suricata suricatta',
    category: 'Savanne',
    habitat: 'Kalahari en droge vlaktes van Zuid-Afrika',
    diet: 'Insecten, schorpioenen, spinnen en kleine hagedissen',
    speed: '32 km/u',
    lifespan: '12–14 jaar',
    weight: '0,6–0,9 kg',
    status: 'Niet bedreigd',
    summary:
      'Stokstaartjes leven in hechte groepen van wel 30 dieren onder de grond. Eén dier staat altijd rechtop op de uitkijk en waarschuwt met verschillende alarmroepen voor gevaar uit de lucht of over de grond.',
    facts: [
      'Donkere ringen rond hun ogen werken als een natuurlijke zonnebril tegen het felle licht.',
      'Ze zijn immuun voor het gif van veel schorpioenen en leren jongen stap voor stap jagen.',
      'Een uitkijkpost gebruikt andere geluidjes voor een arend dan voor een jakhals of slang.',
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
    lifespan: '12–15 jaar',
    weight: '80–180 kg',
    status: 'Kwetsbaar',
    summary:
      'Rendieren zijn gebouwd voor ijzige winters. Hun holle haren houden warmte vast en hun brede hoeven werken als sneeuwschoenen, zodat ze moeiteloos door diepe sneeuw trekken.',
    facts: [
      'Bij rendieren krijgen zowel mannetjes als vrouwtjes een gewei — uniek onder herten.',
      'In de winter veranderen hun ogen van goudgeel naar diepblauw om beter te zien in het donker.',
      'Tijdens het lopen maken hun pezen een zacht klikgeluid zodat de kudde bij elkaar blijft in mist.',
    ],
  },
  {
    id: 'jaguar',
    name: 'Jaguar',
    latinName: 'Panthera onca',
    category: 'Bos & Berg',
    habitat: 'Regenwouden, moerassen en rivieroevers in Zuid- en Midden-Amerika',
    diet: 'Capybara’s, kaaimannen, herten en vissen',
    speed: '80 km/u',
    lifespan: '12–15 jaar',
    weight: '55–110 kg',
    status: 'Gevoelig',
    summary:
      'De jaguar is de grootste katachtige van Amerika en een verrassend sterke zwemmer. In tegenstelling tot veel andere katten zoekt hij het water juist graag op om af te koelen of te jagen.',
    facts: [
      'In verhouding tot zijn lichaam heeft de jaguar de sterkste beet van alle grote katachtigen.',
      'Elke vacht heeft een uniek patroon van rozetten, net als een menselijke vingerafdruk.',
      'Sommige jaguars zijn bijna helemaal zwart (panter), maar in zonlicht zie je de vlekken nog steeds.',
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
      'Zijn oren kunnen tot 15 centimeter lang worden — bijna net zo lang als zijn hele rug.',
      'Zijn poten zijn bedekt met dikke haren zodat hij niet verbrandt op gloeiendheet zand.',
      'Hij haalt bijna al zijn vocht uit zijn eten en hoeft soms maandenlang niet te drinken.',
    ],
  },
  {
    id: 'sneeuwluipaard',
    name: 'Sneeuwluipaard',
    latinName: 'Panthera uncia',
    category: 'Sneeuw & Pool',
    habitat: 'Hoge bergketens van Centraal-Azië en de Himalaya',
    diet: 'Bergschapen, steenbokken, marmotten en vogels',
    speed: '65 km/u',
    lifespan: '15–18 jaar',
    weight: '30–55 kg',
    status: 'Kwetsbaar',
    summary:
      'De sneeuwluipaard wordt vaak de “geest van de bergen” genoemd omdat zijn grijswitte vacht bijna onzichtbaar is tussen rotsen en sneeuw. Hij leeft op hoogtes waar maar weinig andere dieren overleven.',
    facts: [
      'Zijn staart is bijna even lang als zijn lichaam en gebruikt hij als sjaal om zijn neus warm te houden.',
      'Hij kan in één sprong tot wel 15 meter ver springen over diepe kloven.',
      'In tegenstelling tot leeuwen en tijgers kan een sneeuwluipaard niet brullen.',
    ],
  },
  {
    id: 'leeuw',
    name: 'Leeuw',
    latinName: 'Panthera leo',
    category: 'Savanne',
    habitat: 'Open graslanden en savannes van Afrika',
    diet: 'Gnoes, zebra’s, buffels en antilopen',
    speed: '80 km/u',
    lifespan: '10–14 jaar',
    weight: '120–225 kg',
    status: 'Kwetsbaar',
    summary:
      'Leeuwen zijn de enige echte groepsdieren onder de grote katachtigen. Ze leven in troepen waar de vrouwtjes meestal samen jagen en de mannetjes het territorium beschermen.',
    facts: [
      'Het gebrul van een leeuw is op een stille nacht tot 8 kilometer ver te horen.',
      'Een leeuw slaapt of rust gemiddeld 16 tot 20 uur per dag om energie te sparen.',
      'De manen van een mannetje beschermen zijn nek en laten zien hoe gezond en sterk hij is.',
    ],
  },
  {
    id: 'zeeotter',
    name: 'Zeeotter',
    latinName: 'Enhydra lutris',
    category: 'Water & Kust',
    habitat: 'Kelpwouden langs de kust van de noordelijke Stille Oceaan',
    diet: 'Zee-egels, krabben, mosselen en slakken',
    speed: '9 km/u',
    lifespan: '15–20 jaar',
    weight: '22–45 kg',
    status: 'Bedreigd',
    summary:
      'Zeeotters brengen bijna hun hele leven drijvend op hun rug door. Ze zijn een van de weinige zoogdieren die gereedschap gebruiken: ze leggen een steen op hun buik om harde schelpen open te tikken.',
    facts: [
      'Tijdens het slapen houden zeeotters elkaars pootjes vast zodat ze niet wegdrijven.',
      'Hun vacht is de dichtste van alle dieren, met tot wel 150.000 haren per vierkante centimeter.',
      'Onder hun voorpoot hebben ze een klein los huidzakje waarin ze hun favoriete steen bewaren.',
    ],
  },
  {
    id: 'dromedaris',
    name: 'Dromedaris',
    latinName: 'Camelus dromedarius',
    category: 'Woestijn',
    habitat: 'Woestijnen en steppen van Noord-Afrika en het Midden-Oosten',
    diet: 'Dorre grassen, takjes, doornstruiken en zoute planten',
    speed: '65 km/u',
    lifespan: '35–40 jaar',
    weight: '400–600 kg',
    status: 'Gedomesticeerd',
    summary:
      'Een dromedaris heeft één bult en is een meester in overleven bij extreme hitte en droogte. Zijn neusgaten kan hij tijdens zandstormen helemaal dichtklappen.',
    facts: [
      'In zijn bult zit geen water opgeslagen, maar vet dat energie geeft als er weinig eten is.',
      'Hij kan in 10 minuten meer dan 100 liter water drinken om zijn voorraad weer aan te vullen.',
      'Zijn drie oogleden en dubbele wimpers houden rondwaaiend zand uit zijn ogen.',
    ],
  },
  {
    id: 'wolf',
    name: 'Grijze wolf',
    latinName: 'Canis lupus',
    category: 'Bos & Berg',
    habitat: 'Bossen, bergen en vlaktes in Europa, Azië en Noord-Amerika',
    diet: 'Herten, wilde zwijnen, bevers en kleine zoogdieren',
    speed: '60 km/u',
    lifespan: '8–13 jaar',
    weight: '30–60 kg',
    status: 'Niet bedreigd',
    summary:
      'Wolven zijn slimme familiedieren die in roedels leven en nauw samenwerken. Met huilen, houding en geursporen houden ze contact over grote afstanden.',
    facts: [
      'Elke wolf heeft een unieke toon in zijn gehuil, zodat de groep direct hoort wie er roept.',
      'Een wolvenroedel kan op één dag meer dan 50 kilometer afleggen op zoek naar voedsel.',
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
    speed: '36 km/u (onder water)',
    lifespan: '15–20 jaar',
    weight: '22–45 kg',
    status: 'Gevoelig',
    summary:
      'De keizerspinguïn is de grootste pinguïn ter wereld en overleeft de koudste winter op aarde door dicht bij elkaar in grote groepen te staan en telkens van plek te wisselen.',
    facts: [
      'Hij kan dieper dan 500 meter duiken en wel 20 minuten zijn adem inhouden.',
      'De vader houdt het ei wekenlang op zijn voeten onder een warme huidplooi om het tegen ijs te beschermen.',
      'Aan land glijden ze graag op hun buik over de sneeuw om sneller en zuiniger vooruit te komen.',
    ],
  },
  {
    id: 'olifant',
    name: 'Afrikaanse olifant',
    latinName: 'Loxodonta africana',
    category: 'Savanne',
    habitat: 'Savannes, bossen en moerassen in Afrika',
    diet: 'Gras, bladeren, boomschors, vruchten en wortels',
    speed: '40 km/u',
    lifespan: '60–70 jaar',
    weight: '4.000–6.000 kg',
    status: 'Bedreigd',
    summary:
      'Olifanten zijn de grootste landdieren op aarde en staan bekend om hun geweldige geheugen en sterke familiebanden. Een ervaren vrouwtje (de matriarch) leidt de kudde naar waterplekken.',
    facts: [
      'In de slurf van een olifant zitten meer dan 40.000 spieren — maar geen enkel bot.',
      'Ze kunnen met hun poten lage trillingen in de grond voelen van kilometers ver.',
      'Hun grote oren werken als waaiers die het bloed afkoelen in de Afrikaanse hitte.',
    ],
  },
  {
    id: 'flamingo',
    name: 'Flamingo',
    latinName: 'Phoenicopterus roseus',
    category: 'Water & Kust',
    habitat: 'Ondiepe zoute meren en lagunes',
    diet: 'Algen, kleine garnaaltjes en micro-organismen',
    speed: '55 km/u (in de vlucht)',
    lifespan: '20–30 jaar',
    weight: '2,5–4 kg',
    status: 'Niet bedreigd',
    summary:
      'Flamingo’s filteren hun eten ondersteboven met een slim gevormde snavel. Ze worden grijswit geboren en krijgen hun beroemde kleur pas later door wat ze eten.',
    facts: [
      'Flamingo’s krijgen hun roze-oranje kleur door carotenoïden in algen en garnalen.',
      'Ze slapen vaak op één poot omdat hun gewrichten automatisch vergrendelen zonder moeite.',
      'Het “kniegewricht” dat je achteruit ziet buigen, is eigenlijk hun enkel.',
    ],
  },
];

export const QUICK_ANIMAL_FACTS: QuickAnimalFact[] = [
  {
    animal: 'Stokstaartje',
    category: 'Savanne',
    fact: 'Een stokstaartje heeft een natuurlijke zonnebril: de donkere ringen om zijn ogen verminderen schittering van de zon.',
  },
  {
    animal: 'Rendier',
    category: 'Sneeuw & Pool',
    fact: 'Rendieren zijn de enige hertachtigen waarbij zowel de mannetjes als de vrouwtjes een gewei dragen.',
  },
  {
    animal: 'Zeeotter',
    category: 'Water & Kust',
    fact: 'Slapende zeeotters houden elkaars pootjes vast zodat ze ’s nachts niet uit elkaar drijven.',
  },
  {
    animal: 'Jaguar',
    category: 'Bos & Berg',
    fact: 'In verhouding tot zijn grootte bijt de jaguar harder dan een leeuw of tijger.',
  },
  {
    animal: 'Dromedaris',
    category: 'Woestijn',
    fact: 'In de bult van een dromedaris zit vet, geen water. Zo overleeft hij lange tochten met weinig eten.',
  },
  {
    animal: 'Flamingo',
    category: 'Water & Kust',
    fact: 'Pasgeboren flamingo’s zijn grijs en wit; hun roze of oranje kleur komt pas door de algen en garnaaltjes die ze eten.',
  },
  {
    animal: 'Sneeuwluipaard',
    category: 'Sneeuw & Pool',
    fact: 'Een sneeuwluipaard gebruikt zijn dikke, lange staart als sjaal om zijn neus warm te houden als hij slaapt.',
  },
  {
    animal: 'Woestijnvos',
    category: 'Woestijn',
    fact: 'De oren van een fennek geven warmte af in de woestijn en horen insecten die diep onder het zand kruipen.',
  },
  {
    animal: 'Leeuw',
    category: 'Savanne',
    fact: 'Op een stille avond kun je het gebrul van een leeuw tot wel 8 kilometer verderop horen.',
  },
  {
    animal: 'Keizerspinguïn',
    category: 'Sneeuw & Pool',
    fact: 'Keizerspinguïns kunnen ruim 500 meter diep duiken op zoek naar vis en inktvis.',
  },
  {
    animal: 'Grijze wolf',
    category: 'Bos & Berg',
    fact: 'Elke wolf huilt op zijn eigen toonhoogte, zodat de roedel direct weet welke wolf er geluid maakt.',
  },
  {
    animal: 'Afrikaanse olifant',
    category: 'Savanne',
    fact: 'De slurf van een olifant bevat meer dan 40.000 spieren, maar er zit geen enkel bot in.',
  },
];
