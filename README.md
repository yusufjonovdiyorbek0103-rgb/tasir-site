# Tasir sayti

Tasir: banklar uchun shikoyatlar tahlili. Statik landing sahifa (HTML, CSS, JS), GitHub Pages orqali ishlaydi.

## Tuzilishi
- `index.html` — sahifa
- `assets/styles.css` — dizayn
- `assets/main.js` — interaktiv qismlar (menyu, misollar, panel, forma)
- `assets/config.js` — kontaktlar va forma manzili
- `assets/i18n.js` — barcha matnlar: o‘zbek, rus va ingliz tillarida. Til `?lang=ru` yoki `?lang=en` orqali ham ochiladi.

## Kontakt va formani ulash
`assets/config.js` faylida `telegram`, `phone`, `email` va `formEndpoint` (masalan, Formspree) maydonlarini to‘ldiring.
Bo‘sh maydonlar saytda ko‘rinmaydi. `formEndpoint` bo‘sh bo‘lsa, forma so‘rovni yubormaydi.

## Domen ulash
1. Repo ildiziga `CNAME` faylini yarating, ichiga domenni yozing (masalan `tasir.uz`).
2. Domen DNS sozlamalarida GitHub Pages IP manzillariga `A` yozuvlarini qo‘shing:
   `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`,
   `www` uchun esa `CNAME` → `yusufjonovdiyorbek0103-rgb.github.io`.
3. Settings → Pages → Enforce HTTPS ni yoqing.

Saytdagi ro‘yxatlar va panel ma’lumotlari namuna.
