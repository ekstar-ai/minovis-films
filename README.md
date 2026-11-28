# minovis FILMS website

A static portfolio website for minovis FILMS. It uses HTML, CSS and vanilla JavaScript; no build step or package installation is required.

## Run locally

Open `index.html` in a browser, or serve this folder with a local web server. Some browser features (such as clipboard access) work best over `http://localhost` or HTTPS.

## Publish with GitHub Pages

1. Create a new **public** repository on GitHub (for example, `minovis-films`).
2. Upload the contents of this folder to the repository root. Make sure `index.html`, `css/`, `js/`, `photos/`, `videos/` and `thumbnails/` are at the top level.
3. Open the repository's **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch **main** and folder **/(root)**, then save.
6. Wait for the Pages deployment to finish. GitHub will show the published website address in the Pages section.

The project is a static site, so GitHub Pages can host it directly. The local showreel is about 22 MB, which is within GitHub's normal per-file upload limit.

## Notes

- Local MP4 videos close the player automatically when playback ends. YouTube videos use the YouTube IFrame API to close the player when playback ends.
- YouTube playback requires an internet connection.
- The contact form uses the existing Formspree endpoint configured in `contact.html`; test it after publishing.
- The website loads Font Awesome from a CDN, so its icons require an internet connection.
