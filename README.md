# Retro Bollywood TV

A 1990s-style TV that flips through free Hindi and Punjabi channels, plus original writing on Hindi television history.

- Live: https://ivylane22.github.io/retro-tv/
- How to publish, configure analytics and turn on ads: [CONTENT.md](CONTENT.md)

## Content policy
The TV shows Hindi and Punjabi television only, enforced in `isAllowed()` in `src/assets/tv.js`. Sources are iptv-org's Hindi and Punjabi language playlists and nothing else. Major Indian brands (Zee, Sony, Colors, Star, PTC and others) are always allowed. Other channels registered abroad are kept only for entertainment, movies, music or kids, plus Sikh devotional channels for Punjabi. Sports, shopping, business, education, lifestyle, cooking, documentary, adult, Pakistani, dubbed foreign feeds, and Urdu and Kashmiri channels are always dropped. Insecure `http://` streams are tried over `https://`. Channels iptv-org doesn't list (for example Zee TV, Sony SAB, Star Gold) are not sourced from anywhere else. `src/_data/blocklist.json` removes channels on request.

## Monetization policy
Streams are third-party and not licensed by this site, so ads never appear on the TV or on pages that link to a stream. Ads, when enabled, appear only on original editorial pages and only after the visitor consents.
