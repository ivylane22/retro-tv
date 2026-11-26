# Retro TV: Hindi and Indian channels

A 1970s-style TV that flips through free Hindi and Indian channels. Live at https://ivylane22.github.io/retro-tv/

## Content policy

The TV shows Hindi and Indian television only. This is enforced in code (`isAllowed()` in `index.html`) and cannot be changed from the UI.

- **Source:** iptv-org's Hindi-language playlist (`languages/hin.m3u`), not the worldwide index.
- **Bands:** Entertainment, Bollywood Movies, Music, Kids, News, Devotional.
- **Channels registered in India:** kept if they fall in one of those bands.
- **Channels registered abroad:** kept only for entertainment, movies, music or kids (for example StarPlus UK, Colors MENA, Hindi cartoons). Foreign news and religious broadcasters are dropped.
- **Always dropped:** sports, shopping, business, education, lifestyle, cooking, documentary, adult, dubbed foreign feeds, and Urdu, Kashmiri and Punjabi diaspora channels.
- **Not included yet:** regional-language Indian channels (Tamil, Telugu, Bengali, Marathi and others) and English-language Indian channels.
