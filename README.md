# ramka01.github.io

Личный сайт-фильм в четырёх главах. HTML, CSS и JavaScript без сборки и библиотек.

Запустить у себя: `python3 -m http.server` в этой папке, затем открыть `localhost:8000`.

## Что положить вручную

Чужие песни и кадры «Аркейна» в открытый репозиторий не добавлены. На их местах лежат временные файлы, сделанные для этого сайта. Замени их своими под теми же именами, и код менять не придётся.

| Файл | Что это | Формат |
|---|---|---|
| `assets/audio/act-2.m4a` | Глава 2, Stromae и Pomme, Ma Meilleure Ennemie | AAC 160 кбит/с, около −16 LUFS |
| `assets/audio/act-3.m4a` | Глава 3, Frank Ocean | то же |
| `assets/audio/act-4.m4a` | Глава 4, Mac Miller | то же |
| `assets/video/arcane-bg.mp4` | Фон главы 2 для широких экранов | H.264, 1600×900, 24 кадра/с, без звука, 3–5 МБ |
| `assets/video/arcane-bg.jpg` | Его первый кадр | JPG |
| `assets/video/arcane-bg-tall.mp4` | Тот же фон для телефонов | H.264, 608×1068, без звука, до 3 МБ |
| `assets/video/arcane-bg-tall.jpg` | Его первый кадр | JPG |
| `assets/video/edit-card.mp4` | Карточка «Мои эдиты» в главе 2, не фон | H.264 со звуком AAC, до 8 МБ, любые пропорции |
| `assets/video/edit-card.jpg` | Кадр на карточке | JPG |

Как загрузить без программ: открой нужную папку на GitHub, нажми **Add file → Upload files**, перетащи файлы и сохрани. Сайт обновится через пару минут.

Если вертикального видео нет, телефоны возьмут широкое. Пока в аудио лежит временный файл, плеер пишет «Набросок в духе». С настоящим треком пометка исчезает сама.

Для чужой музыки и видео нужны права.

## Что уже настоящее

| Папка | Что внутри |
|---|---|
| `assets/img/portrait/` | Пик Чимбулачка: `mountains.webp` (горы и небо), `figure.webp` (вырезанная фигура с табличкой), `*-depth.webp` (карты глубины, светлое ближе) |
| `assets/img/film/` | 10 кадров главы 3: `frame-01.webp` … `frame-10.webp` и уменьшенные `thumb-01.webp` … `thumb-10.webp` для плёнки |
| `assets/img/hobbies/` | `cat.webp`, кот в маске Иноскэ |
| `assets/audio/wind.m4a` | Ветер для главы 1, сделан для этого сайта |

Из всех фотографий убраны EXIF и геометки. Делай так же с новыми: репозиторий открытый.

## Где менять тексты

Всё в `js/content.js`:

- `tracks`: название и исполнитель. У глав 3 и 4 название пустое, впиши его в `title`
- `frames`: подпись под каждым снимком в `caption`
- `hobbies`: карточки главы 2. Внизу списка есть закомментированный образец новой карточки
- `links`: ссылки в финале, туда же можно добавить контакт

## Как подготовить файлы

Песня:

```bash
ffmpeg -i song.mp3 -vn -af loudnorm=I=-16:TP=-1.5 -ar 44100 -c:a aac -b:a 160k -map_metadata -1 -movflags +faststart act-2.m4a
```

Фоновое видео:

```bash
ffmpeg -i dance.mp4 -an -vf "fps=24,scale=1600:-2" -c:v libx264 -crf 23 -pix_fmt yuv420p -map_metadata -1 -movflags +faststart arcane-bg.mp4
```

Эдит и кадр для карточки:

```bash
ffmpeg -i edit.mp4 -vf "scale='min(1280,iw)':-2" -c:v libx264 -crf 23 -pix_fmt yuv420p -c:a aac -b:a 160k -map_metadata -1 -movflags +faststart edit-card.mp4
```

```bash
ffmpeg -ss 3 -i edit-card.mp4 -frames:v 1 -q:v 4 edit-card.jpg
```

## Устройство

- `js/director.js` следит за прокруткой и запускает переходы из `js/transitions.js`
- `js/audio.js` ведёт два аудиоэлемента по очереди и плавно сводит треки за 2,8 секунды. Включается только по нажатию
- `js/portrait.js` рисует портрет, стекло и параллакс в WebGL
- `js/doodle.js` рисует все линии от руки и заставляет их дрожать
- `js/stand-ins.js` узнаёт временные файлы по размеру в байтах
- `js/chapters/` содержит по файлу на главу

Шрифты Onest и Underdog распространяются по лицензии SIL OFL, тексты лицензий лежат в `assets/fonts`.
