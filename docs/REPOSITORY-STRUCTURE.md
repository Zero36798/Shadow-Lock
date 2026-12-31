# Repository structure

```
├── manifest.json        Extension configuration
├── shadow.html          Main app
├── popup.html           Toolbar popup
├── blocked.html         Blocked-site screen
├── src/
│   ├── scripts/         app, background, content, pages, shared
│   └── styles/          features, layout, pages, performance, themes
├── assets/  icons/      Artwork and icons
├── presets/             Ready-made setups
├── tests/               Repository checks
└── docs/                Screenshots and notes
```

Script and style load order is set in the HTML files and `manifest.json`, not by folder. If you move a file, update those paths and the `importScripts` call in `src/scripts/background/background.js`.
