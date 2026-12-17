// Games centre content: one quiz, five kinds of question, every one with a single right answer.
// Words are written once in English; each language's copy is made by Claude the first time someone
// plays in it, then kept in data/gbank.json. Country names come from the browser (Intl.DisplayNames).
//
// emoji:  { k, clue, cc: [answer, 3 others], why }
// flag:   { k, cc: [answer, 3 others], why }            the answer's flag is shown
// cap:    { k, of: country, o: [answer, 3 others], why } "What is the capital of ...?"
// trivia: { k, q, o: [answer, 3 others], why }
// tf:     { k, q, a: true|false, why }
// The answer is always written first; the server shuffles the order for each round.

const E = (clue, cc, why) => ({ k: "emoji", clue, cc, why });
const F = (cc, why) => ({ k: "flag", cc, why });
const C = (of, o, why) => ({ k: "cap", of, o, why });
const Q = (q, o, why) => ({ k: "trivia", q, o, why });
const T = (q, a, why) => ({ k: "tf", q, a, why });

export const QUIZ = [
  E("🗿🌊🥥", ["cl", "pe", "fj", "ws"], "The moai statues of Easter Island belong to Chile."),
  E("🧂🏜️🦩", ["bo", "cl", "ar", "pe"], "Salar de Uyuni, the world's largest salt flat, full of flamingos."),
  E("🐉🏔️🏹", ["bt", "np", "mn", "la"], "The thunder dragon on its flag, the Himalayas, and archery as the national sport."),
  E("🦎🏝️🌋", ["id", "ph", "my", "pg"], "Komodo dragons live in the wild only in Indonesia."),
  E("🌋♨️🐎", ["is", "no", "nz", "fi"], "Volcanoes, hot springs and the famous Icelandic horse."),
  E("☕🦁⛰️", ["et", "ke", "er", "so"], "The birthplace of coffee, with the Lion of Judah on its old flag."),
  E("🐢🦎🌋", ["ec", "pe", "co", "cr"], "The Galápagos Islands, with their giant tortoises and marine iguanas, belong to Ecuador."),
  E("🦍🌋🌿", ["rw", "ke", "tz", "et"], "Mountain gorillas live on the Virunga volcanoes."),
  E("🧜‍♀️🦢🏰", ["dk", "no", "se", "de"], "Copenhagen's Little Mermaid and Andersen's Ugly Duckling."),
  E("🧛🏰🌲", ["ro", "hu", "bg", "sk"], "Dracula's Bran Castle in Transylvania."),
  E("🍫🍟🧇", ["be", "nl", "fr", "ch"], "Chocolate, fries and waffles: all claimed by Belgium."),
  E("🎭🚤🍝", ["it", "es", "gr", "hr"], "Venice's carnival masks and boats."),
  E("🌮💀🌵", ["mx", "es", "co", "pe"], "The Day of the Dead."),
  E("🦚🐅🕌", ["in", "pk", "bd", "np"], "The peacock and the tiger are its national bird and animal; the Taj Mahal."),
  E("🦓🦒🏔️", ["tz", "ke", "ug", "et"], "Kilimanjaro, Africa's highest mountain, is in Tanzania."),
  E("🦙🏛️⛰️", ["pe", "bo", "ec", "cl"], "Machu Picchu, high in the Andes."),
  E("🎅🦌❄️", ["fi", "no", "se", "ca"], "Rovaniemi, the official Santa Claus Village in Lapland."),
  E("🍀🎻🍺", ["ie", "gb", "is", "nz"], "The shamrock, fiddle music and pubs."),

  F(["gn", "ml", "sn", "cm"], "Guinea: red, yellow, green from the pole. Mali's is the other way round."),
  F(["ci", "ie", "ne", "in"], "Côte d'Ivoire has orange by the pole; Ireland has green there."),
  F(["td", "ro", "ad", "md"], "Chad's flag is almost the same as Romania's; its blue is a little darker."),
  F(["np", "bt", "lk", "la"], "Nepal's is the only national flag that is not a rectangle."),
  F(["lu", "nl", "fr", "ru"], "Luxembourg's blue is lighter than the Netherlands'."),
  F(["mn", "kz", "kg", "bt"], "The Soyombo symbol of Mongolia."),
  F(["ke", "ug", "tz", "mw"], "A Maasai shield with two spears."),
  F(["pw", "jp", "bd", "la"], "Palau: a yellow moon on blue."),
  F(["kg", "tr", "vn", "cn"], "A sun with 40 rays and the crown of a yurt."),
  F(["cy", "mt", "gr", "xk"], "The map of the island of Cyprus."),
  F(["ls", "sz", "bw", "za"], "Lesotho: a Basotho hat."),
  F(["bb", "bs", "jm", "tt"], "Barbados: the broken trident of Neptune."),
  F(["sc", "mu", "km", "cv"], "Seychelles: five stripes fanning out from one corner."),
  F(["kh", "th", "la", "mm"], "Cambodia: Angkor Wat, one of the few buildings on a flag."),
  F(["mz", "ao", "zw", "zm"], "Mozambique: the only national flag with an assault rifle."),
  F(["ug", "ke", "rw", "ss"], "Uganda: the grey crowned crane."),
  F(["dm", "lc", "gd", "vc"], "Dominica: the Sisserou parrot."),
  F(["bt", "np", "mn", "lk"], "Bhutan: the thunder dragon."),

  C("au", ["Canberra", "Sydney", "Melbourne", "Perth"], "Canberra was built as a compromise between Sydney and Melbourne."),
  C("kz", ["Astana", "Almaty", "Bishkek", "Tashkent"], "Almaty was the capital until 1997."),
  C("mm", ["Naypyidaw", "Yangon", "Mandalay", "Vientiane"], "The capital moved from Yangon to Naypyidaw in 2005."),
  C("ng", ["Abuja", "Lagos", "Ibadan", "Kano"], "Abuja replaced Lagos in 1991."),
  C("tr", ["Ankara", "Istanbul", "Izmir", "Bursa"], "Istanbul is the biggest city; Ankara is the capital."),
  C("ca", ["Ottawa", "Toronto", "Montreal", "Vancouver"], "Toronto is the biggest city; Ottawa is the capital."),
  C("ma", ["Rabat", "Casablanca", "Marrakesh", "Fez"], "Casablanca is the biggest city; Rabat is the capital."),
  C("ch", ["Bern", "Zurich", "Geneva", "Basel"], "Bern is the federal city where the government sits."),
  C("nz", ["Wellington", "Auckland", "Christchurch", "Queenstown"], "Auckland is the biggest city; Wellington is the capital."),
  C("vn", ["Hanoi", "Ho Chi Minh City", "Da Nang", "Hue"], "Ho Chi Minh City is the biggest city; Hanoi is the capital."),
  C("br", ["Brasília", "Rio de Janeiro", "São Paulo", "Salvador"], "Brasília replaced Rio de Janeiro in 1960."),
  C("tz", ["Dodoma", "Dar es Salaam", "Arusha", "Zanzibar City"], "Dodoma is the official capital; Dar es Salaam is the biggest city."),
  C("ci", ["Yamoussoukro", "Abidjan", "Bouaké", "Accra"], "Yamoussoukro has been the official capital since 1983; Abidjan is the economic capital."),
  C("lk", ["Sri Jayawardenepura Kotte", "Colombo", "Kandy", "Galle"], "Kotte is the official capital; Colombo is the commercial capital."),
  C("pk", ["Islamabad", "Karachi", "Lahore", "Rawalpindi"], "Karachi was the first capital; Islamabad was built for the job."),
  C("my", ["Kuala Lumpur", "Putrajaya", "Johor Bahru", "George Town"], "Kuala Lumpur is the capital; Putrajaya is only the seat of government."),
  C("ae", ["Abu Dhabi", "Dubai", "Sharjah", "Al Ain"], "Dubai is the biggest city; Abu Dhabi is the capital."),
  C("mt", ["Valletta", "Mdina", "Sliema", "Birkirkara"], "Mdina was the old capital; Valletta is the capital today."),
  C("bz", ["Belmopan", "Belize City", "San Ignacio", "Orange Walk"], "Belmopan was built after a 1961 hurricane hit Belize City."),
  C("ph", ["Manila", "Quezon City", "Cebu City", "Davao City"], "Quezon City was the capital from 1948 to 1976; Manila is again."),

  Q("Which element has the chemical symbol W?", ["Tungsten", "Vanadium", "Osmium", "Yttrium"], "From its old name, wolfram."),
  Q("After the Vatican, which is the smallest country by area?", ["Monaco", "San Marino", "Liechtenstein", "Malta"], "Monaco covers about 2 km²."),
  Q("Which planet has the most known moons?", ["Saturn", "Jupiter", "Uranus", "Neptune"], "Saturn has more than 250 confirmed moons."),
  Q("How many bones does an adult human have?", ["206", "208", "212", "196"], "Babies are born with around 300; many fuse together."),
  Q("What is the longest river in Asia?", ["Yangtze", "Mekong", "Ganges", "Yellow River"], "The Yangtze runs about 6,300 km."),
  Q("What is the largest desert in the world?", ["Antarctica", "Sahara", "Arabian Desert", "Gobi"], "A desert is a place with very little rain or snow, and Antarctica is the biggest."),
  Q("Which country has the most time zones?", ["France", "Russia", "United States", "United Kingdom"], "Thanks to its overseas territories, France has 12."),
  Q("Which blood type can be given to anyone?", ["O negative", "AB positive", "A negative", "B positive"], "O negative is the universal donor for red blood cells."),
  Q("In which year did the Berlin Wall fall?", ["1989", "1991", "1987", "1990"], "It fell on 9 November 1989."),
  Q("Which planet spins on its side?", ["Uranus", "Neptune", "Saturn", "Venus"], "Uranus is tilted about 98 degrees."),
  Q("What is the largest organ inside the human body?", ["Liver", "Lungs", "Brain", "Stomach"], "The skin is bigger, but it is outside; inside, the liver wins."),
  Q("Which is the smallest ocean?", ["Arctic", "Indian", "Southern", "Atlantic"], "The Arctic Ocean is the smallest and shallowest."),
  Q("Which country gave the Statue of Liberty to the United States?", ["France", "United Kingdom", "Spain", "Italy"], "A gift from France in 1886."),
  Q("What is the highest mountain in Africa?", ["Kilimanjaro", "Mount Kenya", "Ras Dashen", "Mount Stanley"], "Kilimanjaro rises 5,895 m."),
  Q("Which language has the most native speakers?", ["Mandarin Chinese", "Spanish", "English", "Hindi"], "Close to a billion people speak Mandarin as their first language."),
  Q("Who painted Guernica?", ["Pablo Picasso", "Salvador Dalí", "Joan Miró", "Francisco Goya"], "Picasso painted it in 1937."),
  Q("Which country has the most lakes?", ["Canada", "Finland", "Russia", "United States"], "Canada has more lakes than the rest of the world put together."),
  Q("About how fast does light travel?", ["300,000 km per second", "150,000 km per second", "30,000 km per second", "3,000,000 km per second"], "Light goes round the Earth about 7.5 times in a second."),

  T("An octopus has three hearts.", true, "One main heart, and two more for the gills."),
  T("The Great Wall of China can be seen from the Moon with the naked eye.", false, "A famous myth: it is far too narrow."),
  T("The top of Mount Everest is the farthest point from the centre of the Earth.", false, "That is Chimborazo in Ecuador, because the Earth bulges at the equator."),
  T("Botanically, bananas are berries.", true, "Bananas are berries; strawberries are not."),
  T("Lightning never strikes the same place twice.", false, "The Empire State Building is hit about 20 times a year."),
  T("A goldfish's memory lasts only three seconds.", false, "Goldfish remember things for months."),
  T("Russia has 11 time zones.", true, "It stretches from the Baltic Sea to the Pacific."),
  T("A day on Venus is longer than its year.", true, "Venus turns so slowly that a day outlasts its trip round the Sun."),
  T("Humans use only 10% of their brain.", false, "Brain scans show we use nearly all of it."),
  T("Honey never goes bad.", true, "Honey thousands of years old has been found in Egyptian tombs, still edible."),
  T("A group of flamingos is called a flamboyance.", true, "That is really its name."),
  T("Sound travels faster in water than in air.", true, "About four times faster."),
  T("Mount Everest is the tallest mountain from base to peak.", false, "Mauna Kea in Hawaii is taller, measured from its base on the sea floor."),
  T("Antarctica is the driest continent.", true, "Some of its valleys have not seen rain for a very long time."),
  T("Bats are blind.", false, "Bats can see; many also use echoes to find their way."),
  T("Australia is wider than the Moon.", true, "Australia is about 4,000 km across; the Moon is about 3,470 km."),
  T("Napoleon was unusually short.", false, "He was about 1.69 m, normal for his time."),
  T("Botanically, a tomato is a fruit.", true, "It grows from a flower and holds seeds."),
];

export const TEXT = {
  emoji: "Guess the country", flag: "Flags", cap: "Capitals", trivia: "General knowledge", tf: "True or false",
  emojiQ: "Which country is this?", flagQ: "Whose flag is this?", capQ: "What is the capital of {c}?",
  yes: "True", no: "False",
};
// the words of each question, in a fixed order per kind, with the explanation last
export const words = x => x.k === "cap" ? [...x.o, x.why] : x.k === "trivia" ? [x.q, ...x.o, x.why] : x.k === "tf" ? [x.q, x.why] : [x.why];
export const nOpts = x => x.k === "tf" ? 2 : 4;
export function englishBank() { return { q: QUIZ.map(words), text: TEXT }; }
// what the page needs besides the words: the kind, the clue, the countries, the true/false answer
export const quizMeta = QUIZ.map(x => ({ k: x.k, clue: x.clue, cc: x.cc, of: x.of, a: x.a }));
