# Ticketify — лендинг business.ticketify.cc (Vercel)

Статический лендинг на чешском (`/`) и английском (`/en`) + одна serverless-функция для формы демо.
Сборки нет: HTML, CSS и JS уже готовы, Vercel раздаёт файлы как есть.

```
index.html        лендинг CZ → /   (адаптив: десктоп + мобилка, CSS/JS внутри файла)
en/index.html     лендинг EN → /en
privacy.html      Zásady ochrany osobních údajů → /privacy      (en/privacy.html → /en/privacy)
cookies.html      Zásady používání cookies → /cookies          (en/cookies.html → /en/cookies)
terms.html        Podmínky užívání webu → /terms               (en/terms.html → /en/terms)
api/lead.js       POST /api/lead → письмо о заявке через Resend
fonts/            шрифты локально (Barlow Condensed, Inter, JetBrains Mono), без Google Fonts
favicon.ico, og-image.png (CZ), og-image-en.png (EN), robots.txt, sitemap.xml
vercel.json       чистые URL, редирект со старого /cz на /, security-заголовки (CSP)
.env.example      переменные окружения
```

## Деплой

1. Положить папку в репозиторий (например `code/landing-static/`) или деплоить напрямую через CLI.
2. Vercel → **Add New → Project** → импортировать репозиторий.
   - Framework Preset: **Other**
   - Root Directory: папка с этим README
   - Build Command: пусто · Output Directory: пусто (корень)
   
   Или из папки: `npx vercel` (preview), затем `npx vercel --prod`.
3. **Settings → Environment Variables** (Production и Preview):

   | Переменная | Значение |
   |---|---|
   | `RESEND_API_KEY` | ключ Resend (секрет) |
   | `LEAD_INBOX` | куда приходят заявки, например `leads@ticketify.cc` |
   | `LEAD_FROM` | отправитель на верифицированном в Resend домене `ticketify.cc`, по умолчанию `leads@ticketify.cc` |

   Это те же значения, что `NUXT_RESEND_API_KEY` / `NUXT_LEAD_INBOX` / `NUXT_LEAD_FROM` у текущего лендинга на DigitalOcean, только без префикса `NUXT_`. После изменения переменных — Redeploy.
4. **Settings → Domains** → добавить `business.ticketify.cc`. В DNS заменить текущую запись (сейчас домен смотрит на DO App Platform) на CNAME, который покажет Vercel (обычно `cname.vercel-dns.com`). SSL Vercel выпустит сам.
5. После переключения DNS — остановить старый компонент `landing` на DO, чтобы не платить за два лендинга.

## Cookies и согласие

- При первом визите внизу появляется плашка **«Cookies a soukromí / Cookies & privacy»** с кнопками «Přijmout vše», «Jen nezbytné» (одинакового веса — так требует практика ÚOOÚ) и «Nastavení» с категориями: nezbytné (всегда), analytické, marketingové. Со ссылками на privacy, cookies и podmínky užívání.
- Выбор хранится в `localStorage` под ключом `tfy_consent` (`{v, t, analytics, marketing}`) 12 месяцев, потом плашка спрашивает снова. Ссылка «Nastavení cookies» в футере открывает настройки повторно; при отзыве согласия страница перезагружается.
- **Сейчас сайт не ставит ни одной cookie** и не грузит ничего со сторонних доменов (шрифты свои). Плашка готова к тому, что вы добавите аналитику или Meta Pixel под рекламу в Инстаграме.

### Как подключить аналитику или Meta Pixel

1. Вставить код перед `</body>` (в `index.html` и `en/index.html`; там уже стоит комментарий-подсказка), поменяв тип скрипта:
   ```html
   <script type="text/plain" data-consent="marketing">
     /* код Meta Pixel */
   </script>
   <script type="text/plain" data-consent="analytics" src="https://…"></script>
   ```
   Такой скрипт не выполнится, пока посетитель не согласится с этой категорией. Для своего кода можно слушать событие `document.addEventListener('tfy:consent', e => e.detail)`; текущий выбор — в `window.tfyConsent`.
2. Разрешить домены инструмента в CSP (`vercel.json` → `script-src`, `connect-src`, `img-src`).
3. Дописать инструмент в таблицу в `cookies.html` и `en/cookies.html` (название, поставщик, цель, срок) и упомянуть получателя в privacy.

## Юридические документы

Базовые тексты на CZ и EN (чешская версия приоритетна), написаны под то, что сайт реально делает:

- **Zásady ochrany osobních údajů / Privacy policy** — správce, какие данные и зачем (форма, переписка, технические логи, выбор cookies), правовые основания по GDPR, сроки хранения (заявки — 24 мес. от последнего контакта), обработчики (Vercel, Resend, почтовый провайдер), передача в США, права, жалоба в ÚOOÚ (Pplk. Sochora 27, Praha 7, uoou.gov.cz).
- **Zásady používání cookies / Cookie policy** — что используется сейчас (только `tfy_consent`), категории, как изменить выбор, § 89 odst. 3 zákona 127/2005 Sb.
- **Podmínky užívání webu / Terms of use** — провайдер, назначение сайта (не оферта), ukázková data и калькулятор — иллюстративные, интеллектуальная собственность, запреты, ответственность, чешское право.
- Внизу каждой страницы — строка с реквизитами компании (по чешскому закону её нужно показывать на сайте предпринимателя).

**Обязательно перед запуском заполнить плейсхолдеры** — они подсвечены жёлтым на страницах:
```bash
grep -rn "DOPLNIT\|TO FILL" --include=*.html .
```
Нужно: obchodní firma, IČO, sídlo, запись в obchodním rejstříku, почтовый провайдер (напр. Google Workspace). Тексты — базовая версия, не юридическая консультация: перед запуском пусть их посмотрит юрист.

Документы платформы (условия для организаторов, договор о zpracování osobních údajů (DPA) с организаторами, условия покупки билетов и privacy для покупателей) — отдельная задача, на лендинге они не нужны.

## Как собираются заявки

1. Посетитель заполняет форму в конце страницы. **Все поля обязательные** (отмечены `*`): jméno / name, organizace / organization, e-mail (проверяется формат), telefon / phone (минимум 4 символа) и галочка согласия на обработку данных. Кнопка неактивна, пока не стоит галочка. Ошибки показываются под каждым полем на языке страницы.
2. Браузер отправляет `POST /api/lead` с JSON `{name, org, email, phone, consent: true, locale: "cz" | "en", website}`. `website` — скрытое поле-ловушка для ботов.
3. Функция `api/lead.js` ещё раз проверяет те же правила на сервере, отсекает ботов, ограничивает 5 заявок / 15 мин с IP и отправляет письмо через Resend на `LEAD_INBOX`.
4. Письмо: тема `New Ticketify lead — <организация>`, в теле все поля, язык страницы (`cz`/`en`), отметка о согласии и время. **Reply-To = e-mail клиента** — достаточно нажать «Ответить».
5. Посетитель видит «Děkujeme! / Thank you!» и обещание ответа в течение 24 часов.

Заявки нигде не хранятся, кроме почтового ящика. Если нужна таблица/CRM — в `api/lead.js` рядом с отправкой письма можно добавить запись в Google Sheets, Notion или HubSpot.

## Проверка после деплоя

```bash
# заявка должна прийти на LEAD_INBOX
curl -i -X POST https://business.ticketify.cc/api/lead \
  -H 'Content-Type: application/json' \
  -d '{"name":"Test","org":"Test s.r.o.","email":"test@example.com","phone":"+420123456789","consent":true,"locale":"cz"}'
```

Ответы API: `200` отправлено · `202` сработал honeypot (бот) · `400` невалидное поле (`error.field`) · `429` лимит 5 заявок / 15 мин с IP · `502` Resend не настроен или упал (смотреть Vercel → Logs).

Руками: плашка cookies в чистом окне браузера, форма (кнопка активна только после галочки согласия), калькулятор, переключатель CZ/EN, `/privacy`, `/cookies`, `/terms`, мобилка ~390 px.

## Перед запуском

- [ ] **Реквизиты компании** во всех юр. документах и футере (`grep` выше).
- [ ] **Юрист** просматривает privacy, cookies и terms.
- [ ] После подключения Meta Pixel / аналитики — обновить таблицу cookies, privacy и CSP.
- [ ] **EN-версия** — перевод сделан вручную в генераторе; пусть носитель английского быстро вычитает `/en`.
- [ ] Rate limit в функции живёт в памяти инстанса (best effort). Если нужен жёсткий лимит — Upstash Redis / Vercel KV.

## Откуда это

Instagram: ссылки на [@ticketify.cc](https://www.instagram.com/ticketify.cc/) в финальном блоке и в футере.

Сгенерировано из дизайна на холсте «Ticketify — nový landing» (артборды Main и Mobile). Цифры в мокапах кабинета — ukázková data и так подписаны на странице.

Долгосрочно лендинг можно перенести в Nuxt-пакет `code/landing` (i18n CZ/EN, тесты, общий код формы); этот пакет — быстрый путь выкатить новый дизайн уже сейчас.
