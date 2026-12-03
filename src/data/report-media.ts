// Pixel sizes of the 2026 report media in /public/report/2026/media (videos: .mp4 + .webp poster; images: .webp).
// Used for width/height attributes so nothing shifts while media loads.
export const media: Record<string, [number, number]> = {
  'cmp-arm-base': [832, 480], 'cmp-arm-phyworld': [832, 480],
  'cmp-astronaut-base': [832, 480], 'cmp-astronaut-phyworld': [832, 480],
  'cmp-boat-base': [832, 480], 'cmp-boat-phyworld': [832, 480],
  'cmp-cats-base': [832, 480], 'cmp-cats-phyworld': [832, 480],
  'cmp-cradle-base': [832, 480], 'cmp-cradle-phyworld': [832, 480],
  'moxin-studio-demo': [1280, 816], 'moxin-voice-demo': [1280, 832],
  'omnirobot-forklift': [1280, 368], 'omnirobot-packing': [960, 540], 'omnirobot-toolkit': [960, 540],
  'phyworld-paris': [832, 480], 'phyworld-ski': [832, 480], 'phyworld-snowboard': [832, 480],
  'qwen3-235b-amd-laptop': [640, 368],
  'vla-bg-checker': [720, 406], 'vla-bg-marble': [720, 406], 'vla-bg-wood': [720, 406],
  'actquant-tasks': [898, 510], 'c2rust-gosim-talk': [1600, 1067], 'flashwam-figure': [1538, 774],
  'henlocal-omarchy': [1600, 1200], 'omnirobot-architecture': [2200, 934],
  'omnirobot-concept': [1400, 1139], 'phyground-framework': [2000, 691], 'phyjudge-example': [1920, 558],
  'worldmodel-gosim-talk': [1600, 1067],
  'wm4-phyworld': [832, 468], 'wm4-cosmos': [832, 468], 'wm4-ltx': [832, 468], 'wm4-omniweave': [832, 468],
  'pg-gravity-ltx': [832, 468], 'pg-gravity-cosmos': [832, 468], 'pg-fluid-cosmos': [832, 468], 'pg-fluid-wan': [832, 468],
  'fw-g1-baseline': [480, 854], 'fw-g1-nodistill': [480, 854], 'fw-g1-flash': [480, 854],
  'henlocal-gosim-sz': [1280, 720], 'henlocal-agic-sz': [1600, 1200],
  'aq-pot-third': [640, 480], 'aq-cylinder-third': [640, 480], 'aq-glass-third': [640, 480], 'aq-cups-third': [640, 480],
};
export const base = '/report/2026/media/';
