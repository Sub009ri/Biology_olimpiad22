# Сайт Всекыргызстанской онлайн-олимпиады по биологии

Astro, статический сайт, RU/KG.

## Команды

- `npm install` — установить зависимости
- `npm run dev` — локальный сервер http://localhost:4321
- `npm test` — юнит-тесты
- `npm run build` — сборка в `dist/`

## Где менять контент

Проще всего — через админку `/admin` (см. ниже). Вручную:

- Даты — `src/data/schedule.json` (окно регистрации = событие `registration`). Тексты событий — `src/i18n/ru.json` и `kg.json`, раздел `schedule`.
- Команда — `src/data/team.json` (фото: положить файл в `public/team/` и указать `"photo": "/team/имя.jpg"`); подписи ролей — `team.roles` в `src/i18n/*.json`.
- Контакты — `src/data/contacts.json` (`null` = не показывать).
- Правила, положение, FAQ — `src/i18n/ru.json`, `kg.json`.
- PDF положения — положить файл `public/polozhenie.pdf`, кнопка «Скачать PDF» появится сама.

## Заявки

См. `apps-script/README.md`. Переменные окружения — `.env.example`.

## Публикация

Vercel или Netlify: импортировать репозиторий, команда сборки `npm run build`, папка `dist`, переменная `PUBLIC_FORM_ENDPOINT`.

## Админка `/admin`

Редактирование всего контента прямо на сайте: даты, команда и фото, контакты, все тексты RU и KG. Каждое сохранение — коммит в GitHub, после него хостинг пересобирает сайт (1–2 минуты).

Локально без GitHub: `npm run dev` → открыть http://localhost:4321/admin/index.html в Chrome/Edge → «Работать с локальным репозиторием» → выбрать папку проекта. Правки сразу пишутся в файлы.

Для работы на опубликованном сайте один раз настроить:

1. Создать репозиторий на GitHub и запушить в него этот проект (ветка `main`).
2. В `public/admin/config.yml` заменить `OWNER/bio-olympiad-kg` на `<ваш-логин>/<имя-репозитория>`, закоммитить.
3. Подключить репозиторий к Vercel или Netlify (сборка `npm run build`, папка `dist`) — каждый коммит будет автоматически публиковаться.
4. Создать токен: GitHub → Settings → Developer settings → Fine-grained tokens → доступ только к этому репозиторию, право **Contents: Read and write**.
5. Открыть `https://<сайт>/admin/` → «Sign In with Token» → вставить токен.

Дать доступ другому редактору — добавить его в collaborators репозитория, он создаёт свой токен.

