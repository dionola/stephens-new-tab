/**
 * Curated country spotlight data. Population figures are rounded estimates.
 * `foods` are Wikipedia article titles (used to fetch a photo + summary).
 */
export type Country = {
  code: string; // ISO 3166-1 alpha-2 (for the flag)
  name: string;
  capital: string;
  population: string;
  languages: string;
  currency: string;
  region: string;
  foods: string[];
  facts: string[];
  /** Commons search query for background photos */
  photos?: string;
  /** Commons orthographic-map file name if it differs from "<name> (orthographic projection).svg" */
  map?: string;
};

export const COUNTRIES: Country[] = [
  {
    code: "JP", name: "Japan", capital: "Tokyo", population: "124 million", languages: "Japanese", currency: "Yen (¥)", region: "East Asia",
    foods: ["Ramen", "Sushi", "Okonomiyaki"],
    facts: [
      "Japan is made up of over 14,000 islands.",
      "Japan has more than 80,000 Shinto shrines and over 75,000 Buddhist temples.",
      "Shinkansen bullet trains have an average delay measured in seconds, not minutes.",
    ],
  },
  {
    code: "IS", name: "Iceland", capital: "Reykjavík", population: "390,000", languages: "Icelandic", currency: "Icelandic króna", region: "Northern Europe",
    foods: ["Skyr", "Plokkfiskur", "Icelandic hot dog"],
    facts: [
      "Iceland's Althing, founded in 930, is one of the oldest parliaments in the world.",
      "Iceland has no native mosquitoes.",
      "Around 85% of Iceland's primary energy comes from renewable sources, mostly geothermal and hydro.",
    ],
  },
  {
    code: "IT", name: "Italy", capital: "Rome", population: "59 million", languages: "Italian", currency: "Euro (€)", region: "Southern Europe",
    foods: ["Carbonara", "Neapolitan pizza", "Risotto"],
    facts: [
      "Italy has more UNESCO World Heritage Sites than any other country.",
      "Vatican City and San Marino are independent countries entirely surrounded by Italy.",
      "Europe's most active volcanoes, Etna and Stromboli, are in Italy.",
    ],
  },
  {
    code: "FR", name: "France", capital: "Paris", population: "68 million", languages: "French", currency: "Euro (€)", region: "Western Europe",
    foods: ["Croissant", "Ratatouille", "Coq au vin"],
    facts: [
      "France is the most visited country in the world.",
      "Thanks to its overseas territories, France spans 12 time zones — more than any other country.",
      "The Louvre is the world's most-visited art museum.",
    ],
  },
  {
    code: "ES", name: "Spain", capital: "Madrid", population: "48 million", languages: "Spanish (plus Catalan, Galician, Basque)", currency: "Euro (€)", region: "Southern Europe",
    foods: ["Paella", "Tortilla de patatas", "Churros"],
    facts: [
      "Spain produces nearly half of the world's olive oil.",
      "Sobrino de Botín in Madrid, founded in 1725, is often cited as the world's oldest continuously operating restaurant.",
      "Spain's national anthem, the Marcha Real, has no official lyrics.",
    ],
  },
  {
    code: "PT", name: "Portugal", capital: "Lisbon", population: "10 million", languages: "Portuguese", currency: "Euro (€)", region: "Southern Europe",
    foods: ["Pastel de nata", "Bacalhau", "Francesinha"],
    facts: [
      "Portugal and England share the world's oldest diplomatic alliance still in force, dating to 1373.",
      "Portugal produces about half of the world's cork.",
      "Lisbon is older than Rome, settled long before the Roman era.",
    ],
  },
  {
    code: "GR", name: "Greece", capital: "Athens", population: "10 million", languages: "Greek", currency: "Euro (€)", region: "Southern Europe",
    foods: ["Moussaka", "Souvlaki", "Spanakopita"],
    facts: [
      "Greece has around 6,000 islands, of which roughly 200 are inhabited.",
      "No part of mainland Greece is more than about 140 km from the sea.",
      "The first modern Olympic Games were held in Athens in 1896.",
    ],
  },
  {
    code: "NO", name: "Norway", capital: "Oslo", population: "5.5 million", languages: "Norwegian", currency: "Norwegian krone", region: "Northern Europe",
    foods: ["Brunost", "Fårikål", "Lefse"],
    facts: [
      "Norway's coastline, including its fjords and islands, is over 100,000 km long.",
      "Norway introduced salmon sushi to Japan in the 1980s.",
      "In Svalbard, the sun doesn't set for about four months in summer.",
    ],
  },
  {
    code: "CH", name: "Switzerland", capital: "Bern", population: "9 million", languages: "German, French, Italian, Romansh", currency: "Swiss franc", region: "Central Europe",
    foods: ["Fondue", "Raclette", "Rösti"],
    facts: [
      "Switzerland has four national languages.",
      "The Gotthard Base Tunnel is the world's longest railway tunnel at 57 km.",
      "There are more than 1,500 lakes in Switzerland.",
    ],
  },
  {
    code: "MA", name: "Morocco", capital: "Rabat", population: "37 million", languages: "Arabic, Berber (Amazigh)", currency: "Moroccan dirham", region: "North Africa",
    foods: ["Tajine", "Couscous", "Pastilla"],
    facts: [
      "The University of al-Qarawiyyin in Fez, founded in 859, is considered the oldest continuously operating university.",
      "Morocco is just 14 km from Spain across the Strait of Gibraltar.",
      "Fez's medina is one of the largest car-free urban areas in the world.",
    ],
  },
  {
    code: "MX", name: "Mexico", capital: "Mexico City", population: "130 million", languages: "Spanish (plus 68 Indigenous languages)", currency: "Mexican peso",
    region: "North America",
    foods: ["Tacos al pastor", "Mole (sauce)", "Chiles en nogada"],
    facts: [
      "Chocolate, chillies and corn were all first domesticated in Mexico.",
      "Mexico City is slowly sinking — in some areas by tens of centimetres a year.",
      "The Great Pyramid of Cholula is the largest pyramid in the world by volume.",
    ],
  },
  {
    code: "PE", name: "Peru", capital: "Lima", population: "34 million", languages: "Spanish, Quechua, Aymara", currency: "Sol", region: "South America",
    foods: ["Ceviche", "Lomo saltado", "Ají de gallina"],
    facts: [
      "Peru is home to thousands of native potato varieties.",
      "Lake Titicaca, shared with Bolivia, is one of the highest navigable lakes in the world.",
      "The Nazca Lines can only be fully appreciated from the air.",
    ],
  },
  {
    code: "VN", name: "Vietnam", capital: "Hanoi", population: "100 million", languages: "Vietnamese", currency: "Đồng", region: "Southeast Asia",
    foods: ["Phở", "Bánh mì", "Bún chả"],
    facts: [
      "Sơn Đoòng is the largest known cave in the world — it has its own jungle and weather.",
      "Vietnam is one of the world's largest exporters of coffee.",
      "Hạ Long Bay has around 1,600 limestone islands and islets.",
    ],
  },
  {
    code: "TH", name: "Thailand", capital: "Bangkok", population: "70 million", languages: "Thai", currency: "Baht", region: "Southeast Asia",
    foods: ["Pad thai", "Tom yum", "Mango sticky rice"],
    facts: [
      "Thailand is the only Southeast Asian country never colonised by a European power.",
      "Bangkok's full ceremonial name is one of the longest place names in the world.",
      "Thailand is one of the world's largest exporters of rice.",
    ],
  },
  {
    code: "IN", name: "India", capital: "New Delhi", population: "1.4 billion", languages: "Hindi, English and 20 other official languages", currency: "Indian rupee",
    region: "South Asia",
    foods: ["Biryani", "Masala dosa", "Butter chicken"],
    facts: [
      "India is the world's most populous country.",
      "Chess is believed to have originated in India as chaturanga.",
      "Meghalaya's Mawsynram is one of the wettest inhabited places on Earth.",
    ],
  },
  {
    code: "KR", name: "South Korea", capital: "Seoul", population: "52 million", languages: "Korean", currency: "Won", region: "East Asia",
    foods: ["Kimchi", "Bibimbap", "Tteokbokki"],
    facts: [
      "Hangul, the Korean alphabet, was created in the 15th century under King Sejong.",
      "South Korea has some of the fastest average internet speeds in the world.",
      "There is a museum in Seoul dedicated entirely to kimchi.",
    ],
  },
  {
    code: "NZ", name: "New Zealand", capital: "Wellington", population: "5.2 million", languages: "English, Māori, NZ Sign Language", currency: "New Zealand dollar",
    region: "Oceania", map: "New Zealand on the globe (Polynesia centered).svg",
    foods: ["Pavlova (food)", "Hāngī", "Hokey pokey (ice cream)"],
    facts: [
      "New Zealand was the first self-governing country to give women the vote, in 1893.",
      "There are roughly five sheep for every person in New Zealand.",
      "Wellington is the southernmost capital city of a sovereign state.",
    ],
  },
  {
    code: "AU", name: "Australia", capital: "Canberra", population: "27 million", languages: "English", currency: "Australian dollar", region: "Oceania",
    foods: ["Lamington", "Meat pie", "Pavlova (food)"],
    facts: [
      "The Great Barrier Reef is the largest living structure on Earth.",
      "Australia is wider than the Moon.",
      "Canberra was purpose-built as a compromise between Sydney and Melbourne.",
    ],
  },
  {
    code: "CA", name: "Canada", capital: "Ottawa", population: "41 million", languages: "English, French", currency: "Canadian dollar", region: "North America",
    foods: ["Poutine", "Butter tart", "Nanaimo bar"],
    facts: [
      "Canada has the longest coastline of any country.",
      "Canada has more lakes than the rest of the world combined.",
      "Canada produces the large majority of the world's maple syrup.",
    ],
  },
  {
    code: "TR", name: "Turkey", capital: "Ankara", population: "85 million", languages: "Turkish", currency: "Turkish lira", region: "Europe & Western Asia", map: "Turkey (orthographic projection).svg",
    foods: ["Baklava", "İskender kebap", "Menemen (food)"],
    facts: [
      "Istanbul spans two continents, Europe and Asia.",
      "Tulips were cultivated in the Ottoman Empire long before they became a Dutch icon.",
      "Göbekli Tepe, around 11,000 years old, is among the oldest known monumental structures.",
    ],
  },
  {
    code: "EG", name: "Egypt", capital: "Cairo", population: "110 million", languages: "Arabic", currency: "Egyptian pound", region: "North Africa",
    foods: ["Koshary", "Ful medames", "Molokhia"],
    facts: [
      "Cleopatra lived closer in time to the Moon landing than to the building of the Great Pyramid.",
      "The Great Pyramid of Giza was the tallest human-made structure for nearly 4,000 years.",
      "About 95% of Egyptians live within a few kilometres of the Nile.",
    ],
  },
  {
    code: "GE", name: "Georgia", capital: "Tbilisi", population: "3.7 million", languages: "Georgian", currency: "Lari", region: "Caucasus", map: "Georgia (orthographic projection).svg",
    foods: ["Khachapuri", "Khinkali", "Churchkhela"],
    facts: [
      "Georgia has one of the oldest known winemaking traditions, around 8,000 years old.",
      "The Georgian alphabet is one of only a handful of unique scripts in the world.",
      "Ushguli is among the highest continuously inhabited settlements in Europe.",
    ],
  },
  {
    code: "AR", name: "Argentina", capital: "Buenos Aires", population: "46 million", languages: "Spanish", currency: "Argentine peso", region: "South America",
    foods: ["Asado", "Empanada", "Dulce de leche"],
    facts: [
      "Aconcagua is the highest mountain outside Asia.",
      "Tango was born in the working-class neighbourhoods of Buenos Aires and Montevideo.",
      "Argentina was home to some of the largest dinosaurs ever found, such as Argentinosaurus.",
    ],
  },
  {
    code: "SE", name: "Sweden", capital: "Stockholm", population: "10.5 million", languages: "Swedish", currency: "Swedish krona", region: "Northern Europe",
    foods: ["Swedish meatballs", "Kanelbulle", "Gravlax"],
    facts: [
      "Sweden has over 260,000 islands — more than any other country.",
      "Under allemansrätten, the right of public access, anyone may roam and camp on most land.",
      "The Icehotel in Jukkasjärvi is rebuilt from ice every winter.",
    ],
  },
  {
    code: "NL", name: "Netherlands", capital: "Amsterdam", population: "18 million", languages: "Dutch", currency: "Euro (€)", region: "Western Europe",
    foods: ["Stroopwafel", "Bitterballen", "Stamppot"],
    facts: [
      "About a quarter of the Netherlands lies below sea level.",
      "There are more bicycles than people in the Netherlands.",
      "Amsterdam has more canals than Venice.",
    ],
  },
  {
    code: "CZ", name: "Czech Republic", capital: "Prague", population: "10.9 million", languages: "Czech", currency: "Czech koruna", region: "Central Europe",
    foods: ["Svíčková", "Trdelník", "Knedlík"],
    facts: [
      "Czechs drink more beer per person than any other nation.",
      "Prague Castle is one of the largest ancient castle complexes in the world.",
      "The word 'robot' comes from a 1920 Czech play by Karel Čapek.",
    ],
  },
  {
    code: "ZA", name: "South Africa", capital: "Pretoria (executive)", population: "63 million", languages: "12 official languages incl. Zulu, Xhosa, Afrikaans, English",
    currency: "Rand", region: "Southern Africa",
    foods: ["Bobotie", "Bunny chow", "Biltong"],
    facts: [
      "South Africa has three capital cities: Pretoria, Cape Town and Bloemfontein.",
      "The Cape Floral Region is one of the richest areas for plant life on Earth.",
      "Vilakazi Street in Soweto was home to two Nobel Peace Prize laureates.",
    ],
  },
  {
    code: "CN", name: "China", capital: "Beijing", population: "1.4 billion", languages: "Mandarin Chinese", currency: "Renminbi (yuan)", region: "East Asia",
    foods: ["Peking duck", "Xiaolongbao", "Mapo tofu"],
    facts: [
      "Despite its size, China uses a single time zone.",
      "Paper, printing, the compass and gunpowder are known as China's Four Great Inventions.",
      "The Grand Canal is the longest artificial river in the world.",
    ],
  },
  {
    code: "ID", name: "Indonesia", capital: "Jakarta", population: "280 million", languages: "Indonesian", currency: "Rupiah", region: "Southeast Asia",
    foods: ["Nasi goreng", "Rendang", "Satay"],
    facts: [
      "Indonesia is the world's largest archipelagic country, with over 17,000 islands.",
      "Komodo dragons, the largest living lizards, live only in Indonesia.",
      "Borobudur is the world's largest Buddhist temple.",
    ],
  },
  {
    code: "IE", name: "Ireland", capital: "Dublin", population: "5.3 million", languages: "Irish, English", currency: "Euro (€)", region: "Northern Europe",
    foods: ["Irish stew", "Soda bread", "Boxty"],
    facts: [
      "Newgrange is older than both Stonehenge and the Great Pyramid.",
      "Halloween has its roots in the ancient Irish festival of Samhain.",
      "The harp is Ireland's national symbol.",
    ],
  },
  {
    code: "HR", name: "Croatia", capital: "Zagreb", population: "3.9 million", languages: "Croatian", currency: "Euro (€)", region: "Southern Europe",
    foods: ["Peka", "Črni rižot", "Štrukli"],
    facts: [
      "The necktie descends from the scarves worn by Croatian soldiers — 'cravat' comes from 'Croat'.",
      "Croatia has more than 1,000 islands along the Adriatic.",
      "The Dalmatian dog breed is named after Croatia's Dalmatia region.",
    ],
  },
  {
    code: "BR", name: "Brazil", capital: "Brasília", population: "212 million", languages: "Portuguese", currency: "Real", region: "South America",
    foods: ["Feijoada", "Pão de queijo", "Brigadeiro"],
    facts: [
      "Brazil is home to around 60% of the Amazon rainforest.",
      "Brazil is the world's largest coffee producer.",
      "Brazil borders every South American country except Chile and Ecuador.",
    ],
  },
  {
    code: "NP", name: "Nepal", capital: "Kathmandu", population: "30 million", languages: "Nepali", currency: "Nepalese rupee", region: "South Asia",
    foods: ["Momo (food)", "Dal bhat", "Sel roti"],
    facts: [
      "Nepal's flag is the only non-rectangular national flag.",
      "Eight of the world's ten highest mountains are in Nepal.",
      "Nepal was never colonised.",
    ],
  },
  {
    code: "JO", name: "Jordan", capital: "Amman", population: "11.5 million", languages: "Arabic", currency: "Jordanian dinar", region: "Western Asia",
    foods: ["Mansaf", "Maqluba", "Knafeh"],
    facts: [
      "Petra was carved into rose-red sandstone cliffs more than 2,000 years ago.",
      "The Dead Sea shore is the lowest point on land on Earth.",
      "Wadi Rum's desert has stood in for Mars in several films.",
    ],
  },
  {
    code: "FI", name: "Finland", capital: "Helsinki", population: "5.6 million", languages: "Finnish, Swedish", currency: "Euro (€)", region: "Northern Europe",
    foods: ["Karelian pasty", "Korvapuusti", "Salmon soup"],
    facts: [
      "Finland has around 3 million saunas — roughly one for every two people.",
      "Finland is often called the land of a thousand lakes; it actually has about 188,000.",
      "Finland has topped the World Happiness Report several years running.",
    ],
  },
  {
    code: "SG", name: "Singapore", capital: "Singapore", population: "6 million", languages: "English, Malay, Mandarin, Tamil", currency: "Singapore dollar", region: "Southeast Asia",
    foods: ["Hainanese chicken rice", "Chilli crab", "Laksa"],
    facts: [
      "Singapore is one of only three surviving city-states in the world.",
      "Some Singapore hawker stalls have been awarded Michelin stars.",
      "Singapore has grown its land area by about 25% through land reclamation.",
    ],
  },
  {
    code: "CL", name: "Chile", capital: "Santiago", population: "20 million", languages: "Spanish", currency: "Chilean peso", region: "South America",
    foods: ["Empanada", "Pastel de choclo", "Completo"],
    facts: [
      "Chile is about 4,300 km long but on average only 175 km wide.",
      "The Atacama is the driest non-polar desert in the world.",
      "Easter Island (Rapa Nui), famous for its moai statues, is part of Chile.",
    ],
  },
  {
    code: "AT", name: "Austria", capital: "Vienna", population: "9.2 million", languages: "German", currency: "Euro (€)", region: "Central Europe",
    foods: ["Wiener schnitzel", "Sachertorte", "Apple strudel"],
    facts: [
      "Vienna's Tiergarten Schönbrunn, founded in 1752, is the oldest zoo still operating.",
      "Mozart was born in Salzburg in 1756.",
      "Around 60% of Austria is covered by the Alps.",
    ],
  },
  {
    code: "TW", name: "Taiwan", capital: "Taipei", population: "23 million", languages: "Mandarin Chinese", currency: "New Taiwan dollar", region: "East Asia",
    foods: ["Bubble tea", "Beef noodle soup", "Gua bao"],
    facts: [
      "Bubble tea was invented in Taiwan in the 1980s.",
      "Taipei 101 was the world's tallest building from 2004 to 2010.",
      "Taiwan's night markets are famous for street food — Shilin is one of the largest.",
    ],
  },
  {
    code: "SCOTLAND", name: "Scotland", capital: "Edinburgh", population: "5.5 million", languages: "English, Scots, Scottish Gaelic", currency: "Pound sterling (£)",
    region: "United Kingdom", map: "Scotland in the UK and Europe.svg",
    foods: ["Haggis", "Cullen skink", "Cranachan"],
    facts: [
      "Scotland's national animal is the unicorn.",
      "Scotland has around 790 islands.",
      "Edinburgh was the first city to have its own fire brigade, in 1824.",
    ],
  },
];

/** Flag image URL (flagcdn serves SVG flags by ISO code). */
export function flagUrl(code: string): string {
  if (code === "SCOTLAND") return "https://flagcdn.com/gb-sct.svg";
  return `https://flagcdn.com/${code.toLowerCase()}.svg`;
}

/** Orthographic globe map from Wikimedia Commons. */
export function mapUrl(c: Country, width = 360): string {
  const file = c.map ?? `${c.name} (orthographic projection).svg`;
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replace(/ /g, "_"))}?width=${width}`;
}
