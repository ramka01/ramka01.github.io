// Весь контент сайта живёт здесь: треки, хобби, кадры, ссылки.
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

// Карточки второй главы. Порядок в списке = порядок на экране, сетка раскладывает их сама.
// kind: photo  карточка с фотографией, img: путь к файлу WebP
//       video  карточка с монтажом, video: путь к MP4 (рядом постер .jpg). Открывается крупно и со звуком
//       tile   карточка со значком, icon: имя из js/icons.js (mountain, music, hourglass, code, camera, game, book, bike, heart)
// note: короткая строка на карточке, story: текст, когда карточка открыта
export const hobbies = [
  { kind: 'photo', title: 'Кот', note: 'В маске Иноскэ', img: 'assets/img/hobbies/cat.webp', story: 'Маска Иноскэ, две катаны и очень серьёзный взгляд.' },
  { kind: 'tile', title: 'Горы', note: '3450 метров', icon: 'mountain', story: 'Пик Чимбулачка, 3450 метров. Доказательство в первой главе.' },
  { kind: 'tile', title: 'Музыка', note: 'Stromae, Frank, Mac', icon: 'music', story: 'Stromae и Pomme, Frank Ocean, Mac Miller. Они и ведут этот сайт от главы к главе.' },
  { kind: 'video', title: 'Мои эдиты', note: 'Открываются со звуком', video: 'assets/video/edit-card.mp4' },
  { kind: 'tile', title: 'Аркейн', note: 'Экко и Паудер', icon: 'hourglass', story: 'Экко и Паудер танцуют по кругу, пока открыта эта глава.' },
  { kind: 'tile', title: 'Код', note: 'Без библиотек', icon: 'code', story: 'Этот сайт собран без библиотек: HTML, CSS и JavaScript. Код открыт на GitHub.' },
  // Ещё одна карточка: скопируй строку и убери // в начале
  // { kind: 'tile', title: 'Новое хобби', note: 'Коротко', icon: 'heart', story: 'Пара предложений о нём.' },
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
