/**
 * Topics are Wikimedia Commons searches limited to "Featured pictures" —
 * the community's highest-rated photos — so quality stays high without an API key.
 */
export type Topic = { key: string; name: string; query: string };
export type TopicGroup = { name: string; topics: Topic[] };

const t = (name: string, query = name): Topic => ({ key: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, query });

export const TOPIC_GROUPS: TopicGroup[] = [
  {
    name: "Nature",
    topics: [
      t("Mountains", "mountain landscape"), t("Forests", "forest"), t("Lakes", "lake"), t("Waterfalls", "waterfall"),
      t("Beaches", "beach"), t("Oceans & coasts", "coast sea"), t("Deserts", "desert dunes"), t("Glaciers", "glacier"),
      t("Volcanoes", "volcano"), t("Canyons", "canyon"), t("Rivers", "river valley"), t("Islands", "island"),
      t("Aurora", "aurora"), t("Night sky", "milky way night sky"), t("Sunsets", "sunset"), t("Autumn", "autumn foliage"),
      t("Winter & snow", "snow winter landscape"), t("Flowers & fields", "flower field"), t("Countryside", "rural landscape"),
      t("Clouds & fog", "fog mist"),
    ],
  },
  {
    name: "Architecture",
    topics: [
      t("Architecture", "architecture"), t("Cathedrals & churches", "cathedral interior"), t("Temples", "temple"),
      t("Mosques", "mosque"), t("Castles", "castle"), t("Bridges", "bridge"), t("Libraries", "library interior"),
      t("Modern architecture", "modern building"), t("Staircases", "staircase"), t("Ceilings & domes", "ceiling dome"),
      t("Palaces", "palace"), t("Lighthouses", "lighthouse"), t("Ruins", "ruins ancient"),
    ],
  },
  {
    name: "Cities & urban",
    topics: [
      t("Skylines", "skyline"), t("Cities at night", "city night"), t("Streets", "street"), t("Old towns", "old town"),
      t("Harbours", "harbour boats"), t("Train stations", "railway station"), t("Markets", "market"), t("Canals", "canal"),
      t("Rooftops", "rooftops view"), t("Parks & gardens", "garden park"),
    ],
  },
  {
    name: "Countries",
    topics: [
      "Japan", "Iceland", "Norway", "Switzerland", "Italy", "France", "Spain", "Portugal", "Greece", "Croatia",
      "Germany", "Austria", "Netherlands", "Scotland", "Ireland", "England", "Czech Republic", "Hungary", "Poland",
      "Turkey", "Morocco", "Egypt", "South Africa", "Kenya", "Namibia", "Tanzania", "India", "Nepal", "China",
      "South Korea", "Taiwan", "Vietnam", "Thailand", "Indonesia", "Philippines", "Australia", "New Zealand",
      "United States", "Canada", "Mexico", "Peru", "Chile", "Argentina", "Brazil", "Bolivia", "Finland", "Sweden",
      "Denmark", "Faroe Islands", "Georgia", "Jordan", "Oman", "United Arab Emirates", "Sri Lanka", "Malaysia",
    ].map((c) => t(c, `intitle:"${c}"`)),
  },
  {
    name: "Cities",
    topics: [
      "Tokyo", "Kyoto", "Osaka", "Seoul", "Hong Kong", "Singapore", "Shanghai", "Taipei", "Bangkok", "Hanoi",
      "Paris", "London", "Rome", "Venice", "Florence", "Barcelona", "Madrid", "Lisbon", "Porto", "Amsterdam",
      "Prague", "Vienna", "Budapest", "Berlin", "Copenhagen", "Stockholm", "Edinburgh", "Dubrovnik", "Istanbul",
      "Marrakesh", "Cairo", "Dubai", "New York City", "San Francisco", "Chicago", "Los Angeles", "Vancouver",
      "Mexico City", "Rio de Janeiro", "Buenos Aires", "Sydney", "Melbourne", "Cape Town", "Reykjavík",
    ].map((c) => t(c, `intitle:"${c}"`)),
  },
];

export const ALL_TOPICS: Topic[] = TOPIC_GROUPS.flatMap((g) => g.topics);

export const topicByKey = (key: string) => ALL_TOPICS.find((x) => x.key === key);
