// Весь контент сайта живёт здесь: треки, хобби, кадры, ссылки.
// Меняй тексты в кавычках, остальной код трогать не нужно.

const listen = q => 'https://music.youtube.com/search?q=' + encodeURIComponent(q);

// title: название, artist: исполнитель. Если название пустое, плеер показывает только исполнителя.
// Пока в assets/audio лежат временные наброски, плеер сам пишет «Набросок в духе». Положи настоящий
// файл под тем же именем, и пометка пропадёт.
export const tracks = [
  { src: 'assets/audio/wind.m4a', title: 'Ветер', artist: 'Высоко в горах' },
  { src: 'assets/audio/act-2.m4a', title: 'Ma Meilleure Ennemie', artist: 'Stromae, Pomme', href: listen('Stromae Pomme Ma Meilleure Ennemie') },
  { src: 'assets/audio/act-3.m4a', title: '', artist: 'Frank Ocean', href: listen('Frank Ocean') }, // впиши название песни
  { src: 'assets/audio/act-4.m4a', title: '', artist: 'Mac Miller', href: listen('Mac Miller') }, // впиши название песни
];

export const chapters = [
  { id: 'gory', name: 'Горы', bar: '#3f79c4' },
  { id: 'hobbi', name: 'Чем я живу', bar: '#140d2e' },
  { id: 'kadry', name: 'Кадры', bar: '#ff6a13' },
  { id: 'final', name: 'Финал', bar: '#90a5b1' },
];

// Фон второй главы. Рядом с каждым видео лежит постер с тем же именем и расширением .jpg.
export const video = { wide: 'assets/video/arcane-bg.mp4', tall: 'assets/video/arcane-bg-tall.mp4' };

// kind: photo  карточка с фотографией, img: путь к файлу WebP
//       video  карточка с монтажом, video: путь к MP4 (рядом постер .jpg). Открывается крупно и со звуком
//       chalk  карточка без фотографии, draw: рисунок мелом (peaks, vinyl, code, hours, star, spiral)
// story: текст на обороте
// at: место на столе в процентах и наклон, отдельно для широкого и узкого экрана
export const hobbies = [
  { kind: 'photo', title: 'Кот', img: 'assets/img/hobbies/cat.webp', story: 'Маска Иноскэ, две катаны и очень серьёзный взгляд.', at: { wide: [12, 62, -6], tall: [27, 42, -6] } },
  { kind: 'video', title: 'Мои эдиты', video: 'assets/video/edit-card.mp4', at: { wide: [82, 25, 4], tall: [70, 34, 5] } },
  { kind: 'chalk', title: 'Горы', draw: 'peaks', story: 'Пик Чимбулачка, 3450 метров. Доказательство в первой главе.', at: { wide: [30, 78, 5], tall: [24, 68, 4] } },
  { kind: 'chalk', title: 'Музыка', draw: 'vinyl', story: 'Stromae и Pomme, Frank Ocean, Mac Miller. Они и ведут этот сайт от главы к главе.', at: { wide: [90, 63, 6], tall: [77, 53, 6] } },
  { kind: 'chalk', title: 'Аркейн', draw: 'hours', story: 'Экко и Паудер танцуют по кругу, пока открыта эта глава.', at: { wide: [74, 68, -5], tall: [50, 60, -3] } },
  { kind: 'chalk', title: 'Код', draw: 'code', story: 'Этот сайт собран без библиотек: HTML, CSS и JavaScript. Код открыт на GitHub.', at: { wide: [31, 51, -4], tall: [76, 73, -5] } },
  // Ещё одна карточка: скопируй строку, убери // в начале и подбери место
  // { kind: 'photo', title: 'Новое хобби', img: 'assets/img/hobbies/moe-hobbi.webp', story: 'Пара строк о нём.', at: { wide: [52, 80, 3], tall: [50, 76, 3] } },
];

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
