# Movie Recommender

A simple movie recommendation system with data fetched from Wikipedia.

## Features
- Fetch real movie data from Wikipedia (2024 & 2025 films)
- Filter movies by genre
- Search movies by title
- JSON Server for local API

## Setup

1. Install dependencies:
```bash
npm install
```

2. Fetch movies from Wikipedia and populate db.json:
```bash
npm run fetch
```

3. Start the JSON server:
```bash
npm run server
```

4. Open `index.html` in your browser

## Usage

The app will be available at:
- Frontend: Open `index.html` in browser
- API: `http://localhost:3000/movies`

## Scripts

- `npm run fetch` - Fetch movies from Wikipedia and update db.json
- `npm run server` - Start JSON server
- `npm start` - Fetch movies and start server

## Data Source

Movies are fetched from Wikipedia pages:
- [2024 in film](https://en.wikipedia.org/wiki/2024_in_film)
- [2025 in film](https://en.wikipedia.org/wiki/2025_in_film)
