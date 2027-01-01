import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, LogIn, Search, X } from 'lucide-react';
import poolRendierImg from '../assets/images/dieren_pool_rendier_1798835351399.jpg';
import savanneStokstaartImg from '../assets/images/dieren_savanne_stokstaart_1798835353222.jpg';
import jaguarFotoImg from '../assets/images/weetje_jaguar_foto_1798835939492.jpg';
import leeuwFotoImg from '../assets/images/weetje_leeuw_foto_1798845626270.jpg';
import pinguinFotoImg from '../assets/images/weetje_pinguin_foto_1798835939420.jpg';
import woestijnvosFotoImg from '../assets/images/weetje_woestijnvos_foto_1798835938034.jpg';
import zeeotterFotoImg from '../assets/images/weetje_zeeotter_foto_1798835938907.jpg';
import habitatBosImg from '../assets/images/habitat_bos_foto_1798845624775.jpg';
import habitatPoolImg from '../assets/images/habitat_pool_foto_1798845624482.jpg';
import habitatSavanneImg from '../assets/images/habitat_savanne_foto_1798845623933.jpg';
import habitatWaterImg from '../assets/images/habitat_water_foto_1798845624396.jpg';
import habitatWoestijnImg from '../assets/images/habitat_woestijn_foto_1798845625200.jpg';
import {
  ANIMAL_PROFILES,
  AnimalHabitat,
  AnimalProfile,
  HABITAT_CATEGORIES,
  LAND_AIR_CATEGORIES,
  MEMBER_BONUS_FACTS,
  WATER_COLD_CATEGORIES,
} from '../data/animalFacts';

interface AnimalInfoSectionProps {
  isLoggedIn: boolean;
  onSignIn: () => void;
}

interface IllustratedFactCard {
  id: string;
  animalId: string;
  animal: string;
  category: Exclude<AnimalHabitat, 'Alle'>;
  title: string;
  fact: string;
  image: string;
  alt: string;
}

const ANIMAL_IMAGES: Record<string, string> = {
  stokstaartje: savanneStokstaartImg,
  rendier: poolRendierImg,
  jaguar: jaguarFotoImg,
  zeeotter: zeeotterFotoImg,
  woestijnvos: woestijnvosFotoImg,
  pinguin: pinguinFotoImg,
  leeuw: leeuwFotoImg,
};

const HABITAT_IMAGES: Record<Exclude<AnimalHabitat, 'Alle'>, string> = {
  Savanne: habitatSavanneImg,
  'Sneeuw & Pool': habitatPoolImg,
  'Bos & Berg': habitatBosImg,
  Woestijn: habitatWoestijnImg,
  'Water & Kust': habitatWaterImg,
};

function getAnimalImage(animal: Pick<AnimalProfile, 'id' | 'name' | 'category'>): {
  src: string;
  alt: string;
  isPortrait: boolean;
} {
  const portrait = ANIMAL_IMAGES[animal.id];
  if (portrait) {
    return {
      src: portrait,
      alt: animal.name,
      isPortrait: true,
    };
  }
  return {
    src: HABITAT_IMAGES[animal.category],
    alt: `Leefgebied van ${animal.name}: ${animal.category}`,
    isPortrait: false,
  };
}

const ILLUSTRATED_FACTS: IllustratedFactCard[] = [
  {
    id: 'weetje-stokstaartje',
    animalId: 'stokstaartje',
    animal: 'Stokstaartje',
    category: 'Savanne',
    title: 'Natuurlijke zonnebril',
    fact: 'De donkere ringen rond de ogen van een stokstaartje houden felle zonnestralen tegen. Zo ziet een uitkijkpost roofvogels al van grote afstand aankomen.',
    image: savanneStokstaartImg,
    alt: 'Stokstaartje op de uitkijk in de savanne',
  },
  {
    id: 'weetje-rendier',
    animalId: 'rendier',
    animal: 'Rendier',
    category: 'Sneeuw & Pool',
    title: 'Beide krijgen een gewei',
    fact: 'Rendieren zijn de enige hertachtigen ter wereld waarbij zowel mannetjes als de meeste vrouwtjes een gewei dragen. In de winter kleurt de reflecterende laag in hun ogen diepblauw om in het donker te zien.',
    image: poolRendierImg,
    alt: 'Rendier met gewei in vallende sneeuw',
  },
  {
    id: 'weetje-jaguar',
    animalId: 'jaguar',
    animal: 'Jaguar',
    category: 'Bos & Berg',
    title: 'De sterkste beet',
    fact: 'In verhouding tot zijn lichaamsgrootte heeft de jaguar de sterkste beet van alle grote katachtigen. Hij zwemt ook graag en jaagt zelfs op kaaimannen en schildpadden.',
    image: jaguarFotoImg,
    alt: 'Jaguar rustend op een tak in het regenwoud',
  },
  {
    id: 'weetje-zeeotter',
    animalId: 'zeeotter',
    animal: 'Zeeotter',
    category: 'Water & Kust',
    title: 'Handen vasthouden in bed',
    fact: 'Slapende zeeotters houden elkaars pootjes vast zodat ze ’s nachts niet wegdrijven. Ze bewaren ook een favoriete steen in een los huidzakje onder hun voorpoot om schelpen open te tikken.',
    image: zeeotterFotoImg,
    alt: 'Zeeotter drijvend op zijn rug bij zonsondergang',
  },
  {
    id: 'weetje-woestijnvos',
    animalId: 'woestijnvos',
    animal: 'Woestijnvos (Fennek)',
    category: 'Woestijn',
    title: 'Oren die koelen en luisteren',
    fact: 'De oren van een fennek kunnen 15 cm lang worden. Ze geven lichaamswarmte af in de woestijn en horen zelfs insecten die onder het zand bewegen.',
    image: woestijnvosFotoImg,
    alt: 'Woestijnvos met grote oren op een zandduin',
  },
  {
    id: 'weetje-pinguin',
    animalId: 'pinguin',
    animal: 'Keizerspinguïn',
    category: 'Sneeuw & Pool',
    title: 'Duiken naar ruim 500 meter',
    fact: 'De keizerspinguïn is de grootste pinguïn op aarde. Hij kan dieper dan 500 meter duiken (gemeten tot 565 meter) en ruim 20 minuten zijn adem inhouden op jacht naar vis en inktvis.',
    image: pinguinFotoImg,
    alt: 'Keizerspinguïn op het zee-ijs van Antarctica',
  },
];

function AnimalScrollCard({
  animal,
  index,
  onSelect,
}: {
  animal: AnimalProfile;
  index: number;
  onSelect: (animal: AnimalProfile) => void;
}) {
  const media = getAnimalImage(animal);
  return (
    <button
      type="button"
      onClick={() => onSelect(animal)}
      className="group flex w-[80vw] sm:w-[300px] lg:w-[320px] shrink-0 snap-start flex-col items-start overflow-hidden rounded-2xl border border-[#272b36] bg-[#12141a] text-left transition-colors hover:border-[#f97316]/75 hover:bg-[#161922] cursor-pointer"
    >
      <div className="relative w-full overflow-hidden bg-[#0a0b0e]">
        <img
          src={media.src}
          alt={media.alt}
          referrerPolicy="no-referrer"
          className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      <div className="flex w-full flex-1 flex-col p-5">
        <div className="flex w-full items-center justify-between gap-2 text-xs font-mono-num">
          <span className="font-semibold text-[#f97316]">
            {String(index + 1).padStart(2, '0')} · {animal.category}
          </span>
          <span className="truncate text-[#71717a]">{animal.speed}</span>
        </div>

        <h4 className="mt-2 font-display text-xl font-bold text-[#f4f4f5] transition-colors group-hover:text-[#fb923c]">
          {animal.name}
        </h4>
        <div className="text-xs italic text-[#71717a]">{animal.latinName}</div>

        <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-[#a1a1aa]">
          {animal.summary}
        </p>

        <div className="mt-4 flex w-full items-center justify-between gap-2 border-t border-[#222630] pt-3.5 text-xs">
          <span className="truncate text-[#a1a1aa]">
            {animal.lifespan} · {animal.status}
          </span>
          <span className="shrink-0 font-semibold text-[#f97316] transition-transform group-hover:translate-x-0.5">
            Lees meer →
          </span>
        </div>
      </div>
    </button>
  );
}

export function AnimalInfoSection({ isLoggedIn, onSignIn }: AnimalInfoSectionProps) {
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const landListRef = useRef<HTMLDivElement | null>(null);
  const waterColdListRef = useRef<HTMLDivElement | null>(null);
  const [activeCategory, setActiveCategory] = useState<AnimalHabitat>('Alle');
  const [query, setQuery] = useState<string>('');
  const [selectedAnimal, setSelectedAnimal] = useState<AnimalProfile | null>(null);

  const filteredAnimals = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ANIMAL_PROFILES.filter((animal) => {
      const matchCat = activeCategory === 'Alle' || animal.category === activeCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        animal.name.toLowerCase().includes(q) ||
        animal.latinName.toLowerCase().includes(q) ||
        animal.category.toLowerCase().includes(q) ||
        animal.summary.toLowerCase().includes(q) ||
        animal.habitat.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, query]);

  const sortWithPortraitsFirst = (list: AnimalProfile[]) =>
    [...list].sort((a, b) => {
      const aHas = ANIMAL_IMAGES[a.id] ? 1 : 0;
      const bHas = ANIMAL_IMAGES[b.id] ? 1 : 0;
      return bHas - aHas;
    });

  const landAnimals = useMemo(
    () =>
      sortWithPortraitsFirst(
        filteredAnimals.filter((animal) => LAND_AIR_CATEGORIES.includes(animal.category)),
      ),
    [filteredAnimals],
  );

  const waterColdAnimals = useMemo(
    () =>
      sortWithPortraitsFirst(
        filteredAnimals.filter((animal) => WATER_COLD_CATEGORIES.includes(animal.category)),
      ),
    [filteredAnimals],
  );

  useEffect(() => {
    if (!selectedAnimal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedAnimal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedAnimal]);

  const scrollRow = (el: HTMLDivElement | null, direction: 'left' | 'right') => {
    if (!el) return;
    const step = Math.max(300, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: direction === 'right' ? step : -step,
      behavior: 'smooth',
    });
  };

  const openAnimalById = (animalId: string) => {
    const match = ANIMAL_PROFILES.find((item) => item.id === animalId);
    if (match) setSelectedAnimal(match);
  };

  const selectedMedia = selectedAnimal ? getAnimalImage(selectedAnimal) : null;

  return (
    <>
      {/* Gecombineerde sectie: Dierenweetjes + 2 swipebare dierenlijsten met afbeeldingen */}
      <section
        id="weetjes"
        className="scroll-mt-20 border-t border-[#1f232c] bg-[#0e1015]"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          {/* 1. Uitgelichte dierenweetjes met foto's */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="font-mono-num text-xs font-semibold uppercase tracking-[0.14em] text-[#f97316]">
                Swipe of scroll opzij
              </div>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#f4f4f5]">
                Dierenweetjes &amp; Info
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#a1a1aa]">
                Scroll opzij voor echte feiten met foto’s en blader meteen verder door beide lijsten met 50 dieren. Klik op een kaart voor alle details.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => scrollRow(carouselRef.current, 'left')}
                aria-label="Scroll weetjes naar links"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#2a2f3c] bg-[#181b22] text-[#f4f4f5] transition-colors hover:border-[#f97316] hover:text-[#f97316] cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollRow(carouselRef.current, 'right')}
                aria-label="Scroll weetjes naar rechts"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#f97316] text-[#0a0b0e] transition-colors hover:bg-[#fb923c] active:bg-[#ea580c] cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            ref={carouselRef}
            className="facts-scroll mt-8 flex gap-5 overflow-x-auto pb-5 snap-x snap-mandatory touch-pan-x"
          >
            {ILLUSTRATED_FACTS.map((card, index) => (
              <article
                key={card.id}
                onClick={() => openAnimalById(card.animalId)}
                className="group w-[84vw] sm:w-[340px] lg:w-[360px] shrink-0 snap-start overflow-hidden rounded-2xl border border-[#272b36] bg-[#12141a] transition-colors hover:border-[#f97316]/75 cursor-pointer flex flex-col"
              >
                <div className="overflow-hidden bg-[#0a0b0e]">
                  <img
                    src={card.image}
                    alt={card.alt}
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono-num">
                    <span className="font-semibold text-[#f97316]">
                      {String(index + 1).padStart(2, '0')} · {card.animal}
                    </span>
                    <span className="text-[#71717a]">{card.category}</span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold text-[#f4f4f5] group-hover:text-[#fb923c] transition-colors">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#a1a1aa] flex-1">
                    {card.fact}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#222630] text-xs font-semibold text-[#f97316]">
                    Bekijk dierenprofiel →
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* 2. Beide swipebare dierenlijsten (50 dieren) met afbeeldingen direct erbij */}
          <div id="dieren" className="scroll-mt-24 mt-12 border-t border-[#1f232c] pt-10">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <div className="font-mono-num text-xs font-semibold uppercase tracking-[0.14em] text-[#f97316]">
                  50 dieren · 2 swipebare lijsten
                </div>
                <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#f4f4f5]">
                  Alle dieren met afbeelding
                </h3>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#a1a1aa]">
                  Filter op leefgebied of zoek een dier op. Klik op een kaart voor snelheid, voeding en 3 echte weetjes.
                </p>
              </div>

              <div className="relative w-full md:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717a]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Zoek een dier..."
                  aria-label="Zoek een dier"
                  className="w-full rounded-lg border border-[#2a2f3c] bg-[#12141a] py-2.5 pl-9 pr-9 text-sm text-[#f4f4f5] placeholder-[#71717a] outline-none transition-colors focus:border-[#f97316]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Wis zoekopdracht"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717a] hover:text-[#f4f4f5] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Underline Category Filter Tabs */}
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 border-b border-[#272b36]">
              {HABITAT_CATEGORIES.map((category) => {
                const active = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    className={
                      active
                        ? 'border-b-2 border-[#f97316] pb-3 text-sm font-semibold text-[#f97316] transition-colors cursor-pointer'
                        : 'border-b-2 border-transparent pb-3 text-sm font-medium text-[#a1a1aa] transition-colors hover:text-[#f4f4f5] cursor-pointer'
                    }
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            {filteredAnimals.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-[#272b36] bg-[#12141a] p-10 text-center">
                <p className="text-sm text-[#a1a1aa]">
                  Geen dieren gevonden voor “{query}”. Probeer een andere naam of kies <span className="text-[#f4f4f5]">Alle</span>.
                </p>
              </div>
            ) : (
              <div className="mt-8 space-y-11">
                {landAnimals.length > 0 && (
                  <div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <div className="font-mono-num text-xs font-semibold uppercase tracking-[0.14em] text-[#f97316]">
                          Lijst 1 · {landAnimals.length} dieren
                        </div>
                        <h4 className="mt-1 font-display text-2xl font-bold text-[#f4f4f5]">
                          Land &amp; Lucht
                        </h4>
                        <p className="mt-1 text-xs text-[#a1a1aa]">
                          Savanne · Bos &amp; Berg · Woestijn — swipe opzij om alle dieren te bekijken
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => scrollRow(landListRef.current, 'left')}
                          aria-label="Scroll Land & Lucht naar links"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#2a2f3c] bg-[#181b22] text-[#f4f4f5] transition-colors hover:border-[#f97316] hover:text-[#f97316] cursor-pointer"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollRow(landListRef.current, 'right')}
                          aria-label="Scroll Land & Lucht naar rechts"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#f97316] text-[#0a0b0e] transition-colors hover:bg-[#fb923c] active:bg-[#ea580c] cursor-pointer"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </div>
                    </div>

                    <div
                      ref={landListRef}
                      className="facts-scroll mt-5 flex gap-5 overflow-x-auto pb-5 snap-x snap-mandatory touch-pan-x"
                    >
                      {landAnimals.map((animal, idx) => (
                        <AnimalScrollCard
                          key={animal.id}
                          animal={animal}
                          index={idx}
                          onSelect={setSelectedAnimal}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {waterColdAnimals.length > 0 && (
                  <div className={landAnimals.length > 0 ? 'border-t border-[#1f232c] pt-9' : ''}>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <div className="font-mono-num text-xs font-semibold uppercase tracking-[0.14em] text-[#f97316]">
                          Lijst 2 · {waterColdAnimals.length} dieren
                        </div>
                        <h4 className="mt-1 font-display text-2xl font-bold text-[#f4f4f5]">
                          Kou, Water &amp; Kust
                        </h4>
                        <p className="mt-1 text-xs text-[#a1a1aa]">
                          Sneeuw &amp; Pool · Water &amp; Kust — swipe opzij om alle dieren te bekijken
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => scrollRow(waterColdListRef.current, 'left')}
                          aria-label="Scroll Kou, Water & Kust naar links"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#2a2f3c] bg-[#181b22] text-[#f4f4f5] transition-colors hover:border-[#f97316] hover:text-[#f97316] cursor-pointer"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollRow(waterColdListRef.current, 'right')}
                          aria-label="Scroll Kou, Water & Kust naar rechts"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#f97316] text-[#0a0b0e] transition-colors hover:bg-[#fb923c] active:bg-[#ea580c] cursor-pointer"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </div>
                    </div>

                    <div
                      ref={waterColdListRef}
                      className="facts-scroll mt-5 flex gap-5 overflow-x-auto pb-5 snap-x snap-mandatory touch-pan-x"
                    >
                      {waterColdAnimals.map((animal, idx) => (
                        <AnimalScrollCard
                          key={animal.id}
                          animal={animal}
                          index={idx}
                          onSelect={setSelectedAnimal}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3. Extra weetjes exclusief voor ingelogde gebruikers */}
          <div className="mt-12 border-t border-[#1f232c] pt-9">
            {isLoggedIn ? (
              <div>
                <div className="font-mono-num text-xs font-semibold uppercase tracking-[0.14em] text-[#f97316]">
                  Extra voor ingelogde leden
                </div>
                <h3 className="mt-1 font-display text-2xl font-bold text-[#f4f4f5]">
                  6 extra dierenweetjes
                </h3>
                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {MEMBER_BONUS_FACTS.map((item, idx) => {
                    const media = getAnimalImage({
                      id: item.animalId,
                      name: item.animal,
                      category: item.category,
                    });
                    return (
                      <article
                        key={item.animalId}
                        onClick={() => openAnimalById(item.animalId)}
                        className="group overflow-hidden rounded-2xl border border-[#2a2f3c] bg-[#12141a] transition-colors hover:border-[#f97316]/70 cursor-pointer flex flex-col"
                      >
                        <div className="overflow-hidden bg-[#0a0b0e]">
                          <img
                            src={media.src}
                            alt={media.alt}
                            referrerPolicy="no-referrer"
                            className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="flex flex-1 flex-col p-5">
                          <div className="font-mono-num text-xs font-semibold text-[#f97316]">
                            {String(idx + 7).padStart(2, '0')} · {item.animal}
                          </div>
                          <h4 className="mt-2 font-display text-lg font-bold text-[#f4f4f5] group-hover:text-[#fb923c] transition-colors">
                            {item.title}
                          </h4>
                          <p className="mt-2 text-sm leading-relaxed text-[#a1a1aa] flex-1">
                            {item.fact}
                          </p>
                          <div className="mt-4 pt-3 border-t border-[#222630] text-xs font-semibold text-[#f97316]">
                            Bekijk dierenprofiel →
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-[#2a2f3c] bg-[#12141a] p-6">
                <div className="flex items-start gap-3.5">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#f97316]" />
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#f4f4f5]">
                      Meer weetjes zien?
                    </h3>
                    <p className="mt-1 text-sm text-[#a1a1aa]">
                      Log in met Google en ontgrendel direct 6 extra gecontroleerde dierenweetjes met afbeeldingen.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="shrink-0 inline-flex items-center justify-center gap-2 rounded-lg bg-[#f97316] px-5 py-2.5 text-sm font-semibold text-[#0a0b0e] transition-colors hover:bg-[#fb923c] active:bg-[#ea580c] cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Inloggen</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Animal Detail Modal */}
      {selectedAnimal && selectedMedia && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={selectedAnimal.name}
          onClick={() => setSelectedAnimal(null)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#2a2f3c] bg-[#12141a] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-hidden border-b border-[#272b36] bg-[#0a0b0e]">
              <img
                src={selectedMedia.src}
                alt={selectedMedia.alt}
                referrerPolicy="no-referrer"
                className="aspect-[16/9] w-full object-cover"
              />
            </div>

            <div className="flex items-start justify-between gap-4 border-b border-[#272b36] p-6">
              <div>
                <div className="font-mono-num text-xs font-semibold text-[#f97316]">
                  {selectedAnimal.category} · {selectedAnimal.status}
                </div>
                <h3 className="mt-1 font-display text-3xl font-bold text-[#f4f4f5]">
                  {selectedAnimal.name}
                </h3>
                <div className="text-sm italic text-[#71717a]">{selectedAnimal.latinName}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAnimal(null)}
                aria-label="Sluiten"
                className="rounded-lg border border-[#2a2f3c] bg-[#181b22] p-2 text-[#a1a1aa] transition-colors hover:border-[#f97316] hover:text-[#f4f4f5] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <p className="text-sm sm:text-base leading-relaxed text-[#d4d4d8]">
                {selectedAnimal.summary}
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-y border-[#272b36] py-5 text-sm">
                <div>
                  <div className="text-xs font-mono-num uppercase tracking-wider text-[#71717a]">
                    Leefgebied
                  </div>
                  <div className="mt-1 font-medium text-[#f4f4f5]">{selectedAnimal.habitat}</div>
                </div>
                <div>
                  <div className="text-xs font-mono-num uppercase tracking-wider text-[#71717a]">
                    Voeding
                  </div>
                  <div className="mt-1 font-medium text-[#f4f4f5]">{selectedAnimal.diet}</div>
                </div>
                <div>
                  <div className="text-xs font-mono-num uppercase tracking-wider text-[#71717a]">
                    Topsnelheid · Gewicht
                  </div>
                  <div className="mt-1 font-mono-num font-medium text-[#f4f4f5]">
                    {selectedAnimal.speed} · {selectedAnimal.weight}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-mono-num uppercase tracking-wider text-[#71717a]">
                    Leeftijd in het wild
                  </div>
                  <div className="mt-1 font-mono-num font-medium text-[#f4f4f5]">
                    {selectedAnimal.lifespan}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-mono-num text-xs font-semibold uppercase tracking-[0.14em] text-[#f97316]">
                  3 leuke weetjes
                </h4>
                <ul className="mt-3 space-y-3">
                  {selectedAnimal.facts.map((fact, index) => (
                    <li
                      key={fact}
                      className="flex items-start gap-3 text-sm leading-relaxed text-[#d4d4d8]"
                    >
                      <span className="font-mono-num text-xs font-bold text-[#f97316] pt-0.5">
                        0{index + 1}.
                      </span>
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedAnimal(null)}
                  className="rounded-lg bg-[#f97316] px-5 py-2.5 text-sm font-semibold text-[#0a0b0e] transition-colors hover:bg-[#fb923c] cursor-pointer"
                >
                  Sluiten
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
