# Библиотека IoT-девайсов

Паспорта устройств, вопросы команде, канбан и журнал действий. Вход через Google, доступ по приглашению.

Сайт статичный и лежит на GitHub Pages. Данные, права и журнал лежат в Supabase. В репозитории данных нет, и класть их сюда нельзя: для бесплатного GitHub Pages он должен быть открытым.

## Запуск

1. **База.** Создайте проект на [supabase.com](https://supabase.com). Откройте SQL Editor, вставьте весь файл `supabase/schema.sql` и нажмите Run.
2. **Первый владелец.** Там же выполните строку со своим email Google, маленькими буквами:
   ```sql
   insert into members (email, role) values ('you@gmail.com', 'owner');
   ```
3. **Вход через Google.** В Supabase откройте Authentication, Providers, Google и скопируйте Callback URL. В [Google Cloud Console](https://console.cloud.google.com/auth/clients) создайте OAuth-клиент типа Web application и вставьте этот адрес в Authorized redirect URIs. Client ID и Client Secret внесите в Supabase. Провайдер Email там же выключите.
4. **Ключи сайта.** В `config.js` впишите Project URL и Publishable key из настроек проекта Supabase. Secret key сюда не вставляйте.
5. **Публикация.** В настройках репозитория на GitHub смените видимость на Public, затем Pages, Deploy from a branch, `main`, `/ (root)`.
6. **Адрес сайта.** В Supabase, Authentication, URL Configuration впишите адрес сайта в Site URL и в Redirect URLs.
7. **Данные.** Войдите на сайт, откройте «Доступ» и нажмите «Загрузить копию».

Чтобы в Google могли войти не только тестовые пользователи, переведите OAuth-приложение в статус In production.

## Права

| Роль | Что может |
|---|---|
| Смотреть | читать всё, включая журнал |
| Редактировать | ещё менять паспорта, задачи и вопросы |
| Владелец | ещё приглашать людей, скачивать и загружать копию |

Права проверяет база, а не страница. Автора и время каждой правки ставит сервер. Через сайт журнал нельзя изменить или стереть, это может только администратор проекта Supabase.

На бесплатном тарифе Supabase нет автоматических копий, а проект встаёт на паузу после недели без обращений. Раз в неделю нажимайте «Скачать копию».

## Файлы

- `index.html`, `style.css`, `app.js`: интерфейс
- `backend.js`: связь с Supabase
- `config.js`: адрес и открытый ключ проекта
- `supabase/schema.sql`: таблицы, права, журнал
- `tests/rights.sql`: проверка прав на чистом локальном Postgres
- `vendor/`: библиотека supabase-js 2.121.0
