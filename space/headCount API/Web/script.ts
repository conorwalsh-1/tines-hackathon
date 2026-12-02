// Web step: prints the whole headCount web app as one HTML page (JS and CSS inlined), like 3B's own
// example. The bundle (site/bundle.js, site/app.css) is built at push time by scripts/web/build.ts.
// Routes live in the hash (/app#/i/<token>); the page calls the Guest/Organiser API routes directly.
const esc = (s: string) => s.replaceAll("</script", "<\\/script").replaceAll("</style", "<\\/style");
const js = esc(await Bun.file(`${import.meta.dir}/site/bundle.js`).text());
const css = esc(await Bun.file(`${import.meta.dir}/site/app.css`).text());
const fonts = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Mountains+of+Christmas:wght@700&family=Lora:wght@400;600&family=Playfair+Display:wght@500;700&family=Cormorant+Garamond:wght@500;700&family=Lato:wght@400;700&family=Fredoka:wght@500;700&family=Nunito:wght@400;700&display=swap";

console.log(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>headCount</title>
  <meta name="description" content="Invites that collect the money.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="${fonts}">
  <style>${css}</style>
</head>
<body class="antialiased">
  <div id="root"></div>
  <script type="module">${js}</script>
</body>
</html>`);
