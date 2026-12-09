# 05-notehub

ДЗ №5 з React: список нотаток, пошук із затримкою, пагінація, створення та видалення. Стек: React + TypeScript + Vite, Axios, TanStack Query, React Paginate, Formik, Yup, CSS Modules.

## Запуск

Потрібен Node.js 22.12+ або актуальний Node.js LTS.

```sh
npm ci
cp .env.example .env.local
npm run dev
```


## Перевірка

```sh
npm test
npm run build
npm run format:check
```

Тести використовують локальні підміни API: перевіряють пошук, пагінацію, валідацію, створення, видалення та поведінку модалки. Реальні запити спрацюють лише після підключення власного токена. API-контракт звірено з документацією GoIT.


