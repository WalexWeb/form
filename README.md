# Дидаскалия Desktop Setup

Репозиторий теперь подготовлен под три сценария:

- `form` — веб-интерфейс на Vite/React.
- `form-server` — API на NestJS/Prisma.
- Electron-обвязка в корне — desktop shell для `.app` и `.exe`.

## Иконки

Desktop-сборка использует иконки из `electron/assets/`:

- `icon.icns` для macOS
- `icon.ico` для Windows
- `icon-source.png` как исходник и runtime-иконка окна

## Быстрый старт

1. Установить зависимости desktop shell:

```bash
npm install
```

2. Установить зависимости приложений:

```bash
npm run setup:apps
```

3. Запустить desktop-режим для разработки:

```bash
npm run desktop:dev
```

Это поднимет:

- Vite на `http://127.0.0.1:5173`
- Nest API на `http://localhost:3000/api`
- Electron-окно поверх текущего интерфейса

## Сборка desktop-версии

Перед упаковкой Electron автоматически пересобирает фронтенд и бэкенд:

```bash
npm run dist:mac
npm run dist:mac:x64
npm run dist:mac:arm64

npm run dist:win
npm run dist:win:x64
npm run dist:win:arm64
```

Артефакты будут появляться в папке `release/`.

## Как устроен desktop runtime

- фронтенд грузится из `form/dist`
- Nest-сервер упаковывается в `resources/backend`
- в packaged-режиме Electron сам поднимает встроенный бэкенд и затем загружает интерфейс
- бэкенд работает на SQLite и хранит локальную базу в системной папке `userData` приложения
- при старте backend автоматически применяет Prisma migrations через `prisma migrate deploy`
