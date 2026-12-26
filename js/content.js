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
// caption: подпись на снимке, alt: описание для тех, кто слушает страницу, а не смотрит.
const frame = (n, caption, alt) => ({ src: `assets/img/film/frame-${n}.webp`, thumb: `assets/img/film/thumb-${n}.webp`, caption, alt });
export const frames = [
  frame('01', 'Розовый вечер над крышей.', 'Розовое закатное небо, провода и красная крыша среди деревьев'),
  frame('02', 'Между домами видно горы.', 'Высокие дома на солнце, в просвете между ними синеют горы'),
  frame('03', 'Фонарь включили раньше, чем стемнело.', 'Парк в сумерках: горящий фонарь, скамейка и ели'),
  frame('04', 'Кот почти слился с тенью.', 'Тёмный кот на тротуаре смотрит вверх из глубокой тени'),
  frame('05', 'Речка, фонари, горы.', 'Синий вечер у речки, ряд фонарей и снежные вершины под облаками'),
  frame('06', 'Солнце сквозь листья.', 'Большое дерево против солнца, под ним на скамейке сидит человек'),
  frame('07', 'Тучи над горами.', 'Зеленоватые тучи над горной грядой и сухим руслом реки'),
  frame('08', 'Ужин повышенной остроты.', 'Рамазан в бордовой кепке держит пачку острой лапши Buldak'),
  frame('09', 'Видно только глаза.', 'Рамазан на улице, высокий тёмно-серый воротник закрывает лицо до глаз'),
  frame('10', 'Молния до самого носа.', 'Рамазан крупным планом, тёмно-зелёная куртка застёгнута до носа'),
];

// Без href строка показывается как обычный текст. Контакты можно добавить сюда же:
// { before: 'Написать мне: ', link: 'Telegram', after: '.', href: 'https://t.me/...' },
export const links = [
  { before: 'Код лежит на ', link: 'GitHub', after: '.', href: 'https://github.com/ramka01' },
  { before: 'А ещё можно ', link: 'вернуться в горы', after: '.', chapter: 0 },
];
