// Весь контент сайта живёт здесь: треки, строки о себе, кадры, ссылки.
// Меняй тексты в кавычках, остальной код трогать не нужно.

const listen = q => 'https://music.youtube.com/search?q=' + encodeURIComponent(q);

// title: название, artist: исполнитель. href: куда ведёт название в плеере.
export const tracks = [
  { src: 'assets/audio/wind.m4a', title: 'Ветер', artist: 'Высоко в горах' },
  { src: 'assets/audio/act-2.m4a', title: 'Ma Meilleure Ennemie', artist: 'Stromae', href: listen('Stromae Ma Meilleure Ennemie') },
  { src: 'assets/audio/act-3.m4a', title: 'Nights', artist: 'Frank Ocean', href: listen('Frank Ocean Nights') },
  { src: 'assets/audio/act-4.m4a', title: 'Congratulations', artist: 'Mac Miller', href: listen('Mac Miller Congratulations') },
];

export const chapters = [
  { id: 'gory', name: 'Горы', bar: '#3f79c4' },
  { id: 'hobbi', name: 'Чем я живу', bar: '#140d2e' },
  { id: 'kadry', name: 'Кадры', bar: '#fdb333' },
  { id: 'final', name: 'Финал', bar: '#90a5b1' },
];

// Фон второй главы. Рядом с каждым видео лежит постер с тем же именем и расширением .jpg.
export const video = { wide: 'assets/video/arcane-bg.mp4', tall: 'assets/video/arcane-bg-tall.mp4' };

// Вторая глава: строки о себе и две ссылки под ними. Строк может быть больше или меньше, порядок тот же, что на экране.
export const about = [
  '18',
  '1 курс IITU',
  'programming engineer',
  'like my carrrr',
];
// icon: имя из js/icons.js
export const social = [
  { name: 'TikTok', icon: 'tiktok', href: 'https://www.tiktok.com/@r.nurmh' },
  { name: 'Instagram', icon: 'instagram', href: 'https://www.instagram.com/rnurmh' },
];

// Картина за третьей главой: для широких экранов и для телефонов.
export const scene = { wide: 'assets/img/flower-boy.webp', tall: 'assets/img/flower-boy-tall.webp' };

// Файлы: assets/img/film/frame-01.webp и уменьшенная копия thumb-01.webp для плёнки.
// alt: описание для тех, кто слушает страницу, а не смотрит.
const frame = (n, alt) => ({ src: `assets/img/film/frame-${n}.webp`, thumb: `assets/img/film/thumb-${n}.webp`, alt });
export const frames = [
  frame('01', 'Розовое закатное небо, провода и красная крыша среди деревьев'),
  frame('02', 'Высокие дома на солнце, в просвете между ними синеют горы'),
  frame('03', 'Парк в сумерках: горящий фонарь, скамейка и ели'),
  frame('04', 'Тёмный кот на тротуаре смотрит вверх из глубокой тени'),
  frame('05', 'Синий вечер у речки, ряд фонарей и снежные вершины под облаками'),
  frame('06', 'Большое дерево против солнца, под ним на скамейке сидит человек'),
  frame('07', 'Зеленоватые тучи над горной грядой и сухим руслом реки'),
  frame('08', 'Рамазан в бордовой кепке держит пачку острой лапши Buldak'),
  frame('09', 'Рамазан на улице, высокий тёмно-серый воротник закрывает лицо до глаз'),
  frame('10', 'Рамазан крупным планом, тёмно-зелёная куртка застёгнута до носа'),
];

// Без href строка показывается как обычный текст. Контакты можно добавить сюда же:
// { before: 'write me on ', link: 'Telegram', after: '.', href: 'https://t.me/...' },
export const links = [
  { before: 'code on ', link: 'GitHub', after: '.', href: 'https://github.com/ramka01' },
  { before: '', link: 'back to top', after: '.', chapter: 0 },
];

// Снимки в финале, до пяти штук. Место зависит от порядка: 1 широкий, 2 портретный, 3 высокий, 4 квадратный, 5 широкий.
// Если файла нет, рамка просто не появится.
const photo = (n, alt) => ({ src: `assets/img/outro/photo-${n}.webp`, alt });
export const outro = [
  photo('01', 'Рисунок из манги: Дэндзи с цветком и Резе показывают языки'),
  photo('02', 'Чёрно-белый портрет: Мак Миллер кричит с закрытыми глазами'),
  photo('03', 'Селфи крупным планом, два пальца подняты у лица'),
  photo('04', 'Чёрно-белый портрет с двойной экспозицией, рука в татуировках лежит на голове'),
  photo('05', 'Чёрно-белое фото: человек лежит на полу у открытой двери с журналом на коленях'),
];
