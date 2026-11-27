# Сайт Всекыргызстанской онлайн-олимпиады по биологии

Astro, статический сайт, RU/KG/EN.

**Вариант 2** (настоящие фото, стебель-график, кайма-шырдак). Вариант 1 — репозиторий `Sub009ri/bio-olympiad-kg`.

- Сайт: https://sub009ri.github.io/Biology_olimpiad22/
- Админка: https://sub009ri.github.io/Biology_olimpiad22/admin/ (вход «Войти с помощью токена доступа»)
- Публикация: GitHub Actions → GitHub Pages при каждом коммите в `main` (`.github/workflows/deploy.yml`).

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

GitHub Pages, автоматически. URL Apps Script задаётся в репозитории: Settings → Secrets and variables → Actions → Variables → `PUBLIC_FORM_ENDPOINT`, затем перезапустить workflow «Deploy to GitHub Pages». Для своего домена: Settings → Pages → Custom domain и `BASE_PATH: /` в workflow.

## Админка `/admin`

Редактирование всего контента прямо на сайте: даты, команда и фото, контакты, все тексты RU и KG. Каждое сохранение — коммит в GitHub, после него хостинг пересобирает сайт (1–2 минуты).

Локально без GitHub: `npm run dev` → открыть http://localhost:4321/admin/index.html в Chrome/Edge → «Работать с локальным репозиторием» → выбрать папку проекта. Правки сразу пишутся в файлы.

Для работы на опубликованном сайте один раз настроить:

1. (Уже сделано) Репозиторий `Sub009ri/Biology_olimpiad22`, публикация через GitHub Pages.
2. Создать токен: GitHub → Settings → Developer settings → Fine-grained tokens → доступ только к этому репозиторию, право **Contents: Read and write**.
3. Открыть https://sub009ri.github.io/Biology_olimpiad22/admin/ → «Войти с помощью токена доступа» → вставить токен. Кнопка «Войти через GitHub» без отдельного OAuth-сервера не работает — используйте токен.

Дать доступ другому редактору — добавить его в collaborators репозитория, он создаёт свой токен.

