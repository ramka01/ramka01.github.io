// Весь контент сайта живёт здесь: треки, хобби, кадры, ссылки.
// Файлы можно менять по одному, код трогать не нужно.

const listen = q => 'https://music.youtube.com/search?q=' + encodeURIComponent(q);

// Сейчас играют собственные наброски. Чтобы поставить другой трек, положи .m4a (AAC)
// в assets/audio и поменяй src, title и note.
export const tracks = [
  { src: 'assets/audio/wind.m4a', title: 'Ветер', note: 'Высоко в горах' },
  { src: 'assets/audio/act-2.m4a', title: 'Набросок в духе', note: 'Ma Meilleure Ennemie', href: listen('Stromae Pomme Ma Meilleure Ennemie') },
  // switchAt: секунда, на которой трек переламывается и глава уходит в ночь
  { src: 'assets/audio/act-3.m4a', title: 'Набросок в духе', note: 'Nights', href: listen('Frank Ocean Nights'), switchAt: 40 },
  { src: 'assets/audio/act-4.m4a', title: 'Набросок в духе', note: 'Circles', href: listen('Mac Miller Circles') },
];

export const chapters = [
  { id: 'gory', name: 'Горы', bar: '#ffffff' },
  { id: 'hobbi', name: 'Чем я живу', bar: '#140d2e' },
  { id: 'kadry', name: 'Кадры', bar: '#ff6a13' },
  { id: 'final', name: 'Финал', bar: '#b4c0c7' },
];

export const video = {
  wide: { src: 'assets/video/dance-wide.mp4', poster: 'assets/video/dance-wide.webp' },
  tall: { src: 'assets/video/dance-tall.mp4', poster: 'assets/video/dance-tall.webp' },
};

// kind: card (картина), screen (скриншот), note (записка без картинки)
// at: место на столе в процентах и наклон, отдельно для широкого и узкого экрана
// ЗАГЛУШКИ: все story, а также две последние записки, ждут настоящих текстов.
export const hobbies = [
  { kind: 'card', title: 'Горы', img: 'assets/img/hobbies/mountains.webp', story: 'Здесь будет история про горы: куда хожу и почему возвращаюсь.', at: { wide: [12, 60, -7], tall: [25, 41, -7] } },
  { kind: 'screen', title: 'Код', img: 'assets/img/hobbies/code.webp', story: 'Здесь будет история про код: что собираю для себя.', at: { wide: [83, 24, 4], tall: [69, 36, 5] } },
  { kind: 'card', title: 'Музыка', img: 'assets/img/hobbies/music.webp', story: 'Здесь будет история про музыку, которая играет на этом сайте.', at: { wide: [90, 63, 6], tall: [75, 59, 7] } },
  { kind: 'note', title: 'Ещё одно хобби', story: 'Свободная записка. Впиши сюда то, о чём обычно не спрашивают.', at: { wide: [29, 76, 5], tall: [27, 65, 4] } },
  { kind: 'card', title: 'Аркейн', img: 'assets/img/hobbies/animation.webp', story: 'Здесь будет история про «Аркейн» и ту самую сцену с танцем.', at: { wide: [73, 66, -5], tall: [50, 53, -3] } },
  { kind: 'note', title: 'И ещё одно', story: 'Вторая свободная записка. Можно заменить её скриншотом.', at: { wide: [30, 45, -4], tall: [72, 77, -6] } },
];

// ЗАГЛУШКИ: сюда встанут личные фотографии (WebP, длинная сторона 1500 px).
const f = (n, alt) => ({ src: `assets/img/film/frame-${n}.webp`, alt });
export const frames = [
  f(1, 'Низкое солнце над морем'), f(2, 'Блики на дне бассейна'), f(3, 'Свет из окна на стене'), f(4, 'Розовые облака'),
  f(5, 'Ночная дорога в свете вспышки'), f(6, 'Размытые огни машин'), f(7, 'Окна дома ночью'), f(8, 'Луна за облаком'),
];

// Без href строка показывается как обычный текст.
export const links = [
  { before: 'Код лежит на ', link: 'GitHub', after: '.', href: 'https://github.com/ramka01' },
  { before: 'Написать мне: сюда встанет Telegram или почта.' }, // ЗАГЛУШКА
  { before: 'А ещё можно ', link: 'вернуться в горы', after: '.', chapter: 0 },
];
