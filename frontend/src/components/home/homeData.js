import {
  Award,
  Droplets,
  Gift,
  LayoutDashboard,
  LogIn,
  MapPin,
  MessageCircle,
  QrCode,
  Scissors,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  TreePine,
  TrendingUp,
  UserPlus,
  Users
} from 'lucide-react';

export const DEFAULT_PROGRAMME = {
  nom: 'NAATAL DAKAR',
  sigle: 'DPDD',
  coordination: 'Direction de la Planification et du Développement Durable',
  initiative: 'Ville de Dakar',
  description:
    "NAATAL DAKAR est l'initiative de la Ville de Dakar pour le reverdissement, la salubrité et la mobilisation citoyenne en faveur d'un Dakar plus vert et plus propre."
};

export const NAV_LINKS = [
  { section: 'objectifs', href: '#objectifs', label: 'Objectifs' },
  { section: 'piliers', href: '#piliers', label: 'Nos piliers' },
  { section: 'fonctionnalites', href: '#fonctionnalites', label: 'La plateforme' },
  { section: 'green-rewards', href: '#green-rewards', label: 'Green Rewards' },
  { section: 'faq', href: '#faq', label: 'FAQ' }
];

export const PILLARS = [
  {
    id: 'reverdissement',
    number: '01',
    icon: TreePine,
    tag: 'Environnement',
    title: 'Reverdissement de Dakar',
    description:
      'Planter, entretenir et suivre les arbres de la capitale pour bâtir une ville plus verte et plus respirable.',
    points: [
      'Suivi des plantations par site et par espèce',
      'Inventaire des arbres avec fiches accessibles par QR code',
      'Mesure du taux de survie des plants'
    ],
    tone: {
      icon: 'bg-emerald-600 text-white shadow-[0_14px_28px_-14px_rgba(5,150,105,0.9)]',
      ghost: 'text-emerald-900/[0.07]',
      check: 'text-emerald-600',
      bar: 'from-emerald-600 via-emerald-500 to-lime-400',
      wash: 'from-emerald-100/80 via-emerald-50/30',
      pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10'
    }
  },
  {
    id: 'salubrite',
    number: '02',
    icon: Trash2,
    tag: 'Cadre de vie',
    title: 'Salubrité et gestion des déchets',
    description:
      'Organiser et suivre les collectes de déchets pour améliorer durablement le cadre de vie des quartiers de Dakar.',
    points: [
      'Suivi des collectes par zone et par période',
      'Indicateurs de tonnage collecté',
      'Rapports pour piloter les actions de propreté'
    ],
    tone: {
      icon: 'bg-sky-600 text-white shadow-[0_14px_28px_-14px_rgba(2,132,199,0.9)]',
      ghost: 'text-sky-900/[0.07]',
      check: 'text-sky-600',
      bar: 'from-sky-600 via-sky-500 to-cyan-300',
      wash: 'from-sky-100/80 via-sky-50/30',
      pill: 'bg-sky-50 text-sky-700 ring-sky-600/10'
    }
  },
  {
    id: 'mobilisation',
    number: '03',
    icon: Users,
    tag: 'Citoyenneté',
    title: 'Mobilisation citoyenne',
    description:
      'Sensibiliser les habitants et fédérer les énergies autour des actions environnementales du programme.',
    points: [
      'Sensibilisation des citoyens, des écoles et des quartiers',
      'Équipes de bénévoles avec codes d’invitation',
      'Caravanes et actions de terrain coordonnées'
    ],
    tone: {
      icon: 'bg-amber-500 text-white shadow-[0_14px_28px_-14px_rgba(217,119,6,0.9)]',
      ghost: 'text-amber-900/[0.08]',
      check: 'text-amber-600',
      bar: 'from-amber-500 via-amber-400 to-yellow-300',
      wash: 'from-amber-100/80 via-amber-50/30',
      pill: 'bg-amber-50 text-amber-700 ring-amber-600/10'
    }
  }
];

export const FEATURES = [
  {
    id: 'tableau-de-bord',
    tag: 'Pilotage',
    icon: LayoutDashboard,
    title: 'Tableau de bord et pilotage',
    description:
      'Indicateurs clés, avancement de la campagne, graphiques et rapports exportables pour suivre les résultats en temps réel.'
  },
  {
    id: 'carte',
    tag: 'Territoire',
    icon: MapPin,
    title: 'Carte interactive',
    description:
      'Visualisation des interventions et des plantations sur le territoire de Dakar pour mieux cibler les actions.'
  },
  {
    id: 'arbres-connectes',
    tag: 'Inventaire',
    icon: QrCode,
    title: 'Arbres connectés',
    description:
      'Inventaire des plantes, fiche détaillée de chaque arbre et lecture par QR code directement sur le terrain.'
  },
  {
    id: 'green-rewards',
    tag: 'Engagement',
    icon: Gift,
    title: 'Green Rewards',
    description:
      'Des points éco-citoyens récompensent les gestes utiles, avec des avantages chez les partenaires et des défis à relever.'
  },
  {
    id: 'equipes',
    tag: 'Coordination',
    icon: MessageCircle,
    title: 'Équipes et messagerie',
    description:
      'Coordination des équipes de bénévoles, adhésion par code d’invitation et échanges instantanés entre membres.'
  },
  {
    id: 'securite',
    tag: 'Confiance',
    icon: ShieldCheck,
    title: 'Sécurité et rôles',
    description:
      'Accès protégé, permissions adaptées à chaque rôle et gestion sécurisée des comptes par les administrateurs.'
  }
];

export const REWARD_ACTIONS = [
  {
    icon: Droplets,
    title: 'Arroser un arbre',
    description: 'Offrir de l’eau à un arbre planté pour favoriser sa croissance.'
  },
  {
    icon: Scissors,
    title: 'Entretenir un arbre',
    description: 'Désherber, pailler ou tailler un arbre planté.'
  },
  {
    icon: TreePine,
    title: 'Reboiser',
    description: 'Participer à une plantation ou à une transplantation.'
  },
  {
    icon: Trash2,
    title: 'Nettoyage collectif',
    description: 'Nettoyer les abords d’un arbre ou d’un site planté.'
  }
];

export const REWARD_BENEFITS = [
  {
    icon: Store,
    title: 'Chez les partenaires',
    description: 'Des réductions en FCFA chez les commerçants partenaires.'
  },
  {
    icon: Award,
    title: 'Défis et badges',
    description: 'Relevez des défis écologiques et collectionnez des badges.'
  },
  {
    icon: TrendingUp,
    title: 'Classement citoyen',
    description: 'Suivez votre progression et comparez vos efforts.'
  }
];

export const PARTICIPATION_STEPS = [
  {
    number: '1',
    label: 'Étape 01',
    icon: UserPlus,
    title: 'Créez votre compte citoyen',
    description:
      'Inscrivez-vous depuis la page de connexion avec vos coordonnées et un mot de passe sécurisé de 8 caractères.'
  },
  {
    number: '2',
    label: 'Étape 02',
    icon: LogIn,
    title: 'Connectez-vous à votre espace',
    description:
      'Consultez les données du programme, la carte des interventions, les équipes et votre espace Green Rewards.'
  },
  {
    number: '3',
    label: 'Étape 03',
    icon: Sparkles,
    title: 'Contribuez à votre échelle',
    description:
      'Participez aux actions de terrain, suivez les résultats de la campagne et valorisez vos gestes pour l’environnement.'
  }
];

const MASCULINE_INSTITUTIONS =
  /^(ministère|secrétariat|conseil|département|service|centre|office|programme|fonds|institut|observatoire|comité|haut)/i;

// Ajoute l'article défini devant un nom d'institution (« Ville de Dakar » →
// « la Ville de Dakar », « Direction… » → « la Direction… », « Ministère… » →
// « le Ministère… ») pour des phrases naturelles dans la FAQ.
const withDefiniteArticle = (name) => {
  const value = String(name || '').trim();
  if (!value) return '';
  if (/^(la|le|les|l’|l')\s/i.test(value)) return value;
  return `${MASCULINE_INSTITUTIONS.test(value) ? 'le' : 'la'} ${value}`;
};

export const buildFaqItems = ({ programmeName, initiative, coordination }) => [
  {
    question: `Qu’est-ce que ${programmeName} ?`,
    answer: `${programmeName} est une initiative de ${withDefiniteArticle(initiative)} pilotée par ${withDefiniteArticle(coordination)}. Le programme s’articule autour de trois piliers complémentaires : le reverdissement de Dakar, la salubrité et la gestion des déchets, et la mobilisation citoyenne.`
  },
  {
    question: 'Comment créer mon compte et que puis-je faire ensuite ?',
    answer:
      'Cliquez sur « Créer un compte », renseignez vos coordonnées et choisissez un mot de passe de 8 caractères comprenant une majuscule, une minuscule, un chiffre et un caractère spécial. Un compte créé en ligne dispose d’un accès en lecture seule : un administrateur peut ensuite vous attribuer des droits de saisie ou de gestion selon votre rôle dans le programme.'
  },
  {
    question: 'Qu’est-ce que Green Rewards ?',
    answer:
      'Green Rewards valorise vos gestes éco-citoyens : arrosage, entretien, reboisement ou nettoyage collectif. Les points sont crédités après validation de l’intervention, puis utilisables chez les commerçants partenaires pour bénéficier de réductions en FCFA. Vous pouvez aussi relever des défis, gagner des badges et suivre votre progression dans le classement citoyen.'
  },
  {
    question: 'Comment fonctionnent les arbres connectés ?',
    answer:
      'Chaque arbre inventorié dispose d’une fiche détaillée : espèce, site, date de plantation, état, entretien et localisation. Il suffit de scanner son QR code depuis un téléphone pour consulter cette fiche sur place, ce qui facilite le suivi et la mise à jour de l’inventaire par les équipes de terrain.'
  },
  {
    question: 'Mes données et mon accès sont-ils sécurisés ?',
    answer:
      'Oui. L’accès à l’espace de travail exige une session authentifiée et les permissions sont contrôlées côté serveur pour chaque rôle. Les pages publiques se limitent à cette présentation du programme, à la connexion et à la fiche publique d’un arbre scanné.'
  }
];
