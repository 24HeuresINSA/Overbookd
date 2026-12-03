type Edition = {
  title: string;
  veterans: string[];
  newcomers: string[];
};

export const EDITIONS: Edition[] = [
  {
    title: "Édition 46bis",
    veterans: [
      "Thibaut - Bigou",
      "Tom - Nimbus",
      "Hamza - Cookie",
      "Tit - Goelise",
      "François Rault",
      "Antoine - Pelican",
    ],
    newcomers: [],
  },
  {
    title: "47ème édition",
    veterans: [
      "Tit - Goelise",
      "Tom - Nimbus",
      "Hamza - Cookie",
      "François Rault",
      "Antoine - Pelican",
    ],
    newcomers: [
      "Damien - Hublot",
      "Antoine - Piron Dragon",
      "Thibaut - Moule",
      "Lorenzo",
      "François",
      "Thomas - Ginny",
      "Léo - Shagasse",
      "Lucas - Conforama",
      "Hugo - Cashless",
    ],
  },
  {
    title: "48ème édition",
    veterans: [
      "Antoine - Piron Dragon",
      "Tit - Goelise",
      "Damien - Hublot",
      "Hamza - Cookie",
      "Léo - Shagasse",
      "Lucas - Conforama",
    ],
    newcomers: [
      "Phanie - Qraby",
      "Adèle - Franck",
      "Léon - Tartibon",
      "Mathieu - Mussex",
      "Tristan - GPS",
      "Louis Charnay",
      "Maxime Brossard",
    ],
  },
  {
    title: "49ème édition",
    veterans: [
      "Léon - Tartibon",
      "Léo - Shagasse",
      "Tit - Goelise",
      "Phanie - Qraby",
      "Antoine - Piron Dragon",
      "Tristan - GPS",
      "Louis Charnay",
    ],
    newcomers: ["Luc - Hluc", "Polo", "Armand - GPS", "Cédric", "Dorian Gorse"],
  },
  {
    title: "50ème édition",
    veterans: [
      "Léon - Tartibon",
      "Léo - Shagasse",
      "Polo",
      "Tit - Goelise",
      "Phanie - Qraby",
      "Luc - Hluc",
      "Armand - GPS",
    ],
    newcomers: [
      "Lucas L'Homme",
      "Anatole",
      "Lison",
      "Oïlhan",
      "JayJay",
      "Frodon",
      "Marius - Capitarius",
      "Gaspard - Proxy",
      "Elsa",
      "Paul Roche",
    ],
  },
  {
    title: "51ème édition",
    veterans: [
      "Polo",
      "Léon - Tartibon",
      "Tit - Goelise",
      "Phanie - Qraby",
      "Luc - Hluc",
      "Marius - Capitarius",
      "JayJay",
      "Frodon",
    ],
    newcomers: ["Armand", "Gabriel - Pavé"],
  },
  {
    title: "52ème édition",
    veterans: [
      "Armand",
      "Polo",
      "Léon - Tartibon",
      "Tit - Goelise",
      "Phanie - Qraby",
      "JayJay",
      "Marius - Capitarius",
    ],
    newcomers: [
      "César",
      "Emile",
      "Harish",
      "Maxime",
      "Jade",
      "Lelahel - Roi Creusois",
      "Zineb",
      "Yoha",
      "Vincent",
      "Liana",
      "Pierre",
      "Joannes",
      "Thibault",
    ],
  },
];

export const DEVELOPERS: string[] = [
  ...new Set(
    EDITIONS.flatMap(({ veterans, newcomers }) => [...veterans, ...newcomers]),
  ),
];
