# Retro Bollywood TV

A 1990s-style TV that flips through free Hindi and Indian channels, plus original writing on Hindi television history.

- Live: https://ivylane22.github.io/retro-tv/
- How to publish, configure analytics and turn on ads: [CONTENT.md](CONTENT.md)

## Content policy
The TV shows Hindi and Indian television only, enforced in `isAllowed()` in `src/assets/tv.js`: source is iptv-org's Hindi playlist; channels registered abroad are kept only for entertainment, movies, music or kids; sports, shopping, business, education, lifestyle, cooking, documentary, adult, dubbed foreign feeds and Urdu, Kashmiri and Punjabi diaspora channels are always dropped. `src/_data/blocklist.json` removes channels on request.

## Monetization policy
Streams are third-party and not licensed by this site, so ads never appear on the TV or on pages that link to a stream. Ads, when enabled, appear only on original editorial pages and only after the visitor consents.
