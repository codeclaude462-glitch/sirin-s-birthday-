# Sirene's birthday website
**Run:** unzip, then open `index.html`. No installation or build step.
**Share:** upload the whole folder to any static host (e.g. drag it onto Netlify Drop). Anyone with the link can see it.
**Gift opening:** the 3D box and card are in `style.css` (bottom) and `app.js` ("gift intro"). `card` in `config.js` picks the letter paragraphs shown on the card.
**Look:** `style.css`.
**Tests:** `pip install playwright`, `playwright install chromium`, `python tests/test_site.py`. Last run: `tests/results.txt`.
**Edit:** `config.js` holds the date, letters, translations, gallery and music.
**Music:** `assets/music.mp3` is an original music-box recording of "Happy Birthday" (public-domain melody). Replace it to use your own; a built-in synth plays if it is missing.
**Photos:** copy into `assets/` and add the names to `gallery`.
Fonts load from Google Fonts; offline, the device's fonts are used.
