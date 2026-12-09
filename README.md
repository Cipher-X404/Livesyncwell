# LifeSyncWell

The homepage is `index.html`. Public pages and private Pressroom templates are kept separate; the login and dashboard are **not** static pages.

| Location | Contents |
| --- | --- |
| `pages/` | Generated public pages, including articles, the library and the newsletter |
| `assets/` | Public CSS, JavaScript, fonts, images, video and the printable field kit |
| `src/content/` | Editable page bodies and story records |
| `src/partials/` | Shared head, navigation, footer and script includes |
| `tools/` | Static assembler, link checker and print utilities |
| `admin/` | Pressroom server, tests and staff assets; login and dashboard live in `templates/login.html` and `templates/dashboard.html` |

Edit the sources rather than the generated HTML, then run:

```sh
python3 tools/build.py
python3 tools/check_site.py
```

For **static hosting**, publish only `index.html`, `pages/`, `assets/`, `robots.txt` and `sitemap.xml`. If migrating an existing static deployment, configure the host to redirect former root page URLs such as `/about.html` to `/pages/about.html`. Leave `/index.html` at the root.

For **staff access, live publishing and newsletter signup**, run the application in [the Pressroom guide](admin/README.md). Open `/admin` directly; the public journal does not link to it. The application handles the old public URLs automatically.
