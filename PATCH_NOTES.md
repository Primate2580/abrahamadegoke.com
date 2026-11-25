# Patch 8: duplicate button

Extract over your project folder (replace files). No database changes. Then run `npm run deploy`.

Changed: worker/index.js, src/pages/Admin.jsx, src/pages/AdminPosts.jsx, src/pages/AdminMore.jsx

- New "Duplicate" link next to Delete in Admin > Blog, Portfolio, Podcast and Series.
- The copy is saved as an unpublished draft named "Copy of ...", with its own web address, and opens in the editor so you can rename and change it.
- Duplicating a series also copies its list of teachings (the articles and episodes themselves are not copied).
