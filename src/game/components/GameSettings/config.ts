export const controls = [
  {
    key: 'music',
    label: 'Музыка',
    range: { key: 'volume', label: 'Громкость', min: 0 },
  },
  {
    key: 'motion',
    label: 'Анимации',
    range: { key: 'intensity', label: 'Сила эффектов', min: 10 },
  },
  { key: 'flashes', label: 'Вспышки молний', range: undefined },
] as const;
