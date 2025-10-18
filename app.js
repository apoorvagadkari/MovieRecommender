// Fetch and filter movies based on user input and genre

document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('userForm');
    const resultDiv = document.getElementById('result');
    const releaseDateSelect = document.getElementById('releaseDate');
    const genreSelect = document.getElementById('genre');

    function applyGenreBackground(genre) {
        const body = document.body;
        const classes = ['bg-genre-all','bg-genre-comedy','bg-genre-action','bg-genre-romance','bg-genre-crime','bg-genre-thrill','bg-genre-gore','bg-genre-drama'];
        body.classList.remove(...classes);
        const key = (genre || 'all').toLowerCase();
        const map = {
            'all': 'bg-genre-all',
            'comedy': 'bg-genre-comedy',
            'action': 'bg-genre-action',
            'romance': 'bg-genre-romance',
            'crime': 'bg-genre-crime',
            'thrill': 'bg-genre-thrill',
            'gore': 'bg-genre-gore',
            'drama': 'bg-genre-drama'
        };
        body.classList.add(map[key] || 'bg-genre-all');
    }

    // Apply background on genre change
    genreSelect.addEventListener('change', (e) => {
        applyGenreBackground(e.target.value);
    });

    // Initial background
    applyGenreBackground(genreSelect.value || 'all');

    // Populate release date dropdown
    fetch('http://localhost:3000/movies')
        .then(res => res.json())
        .then(movies => {
            const uniqueDates = Array.from(new Set(movies.map(m => m.releaseDate))).sort();
            uniqueDates.forEach(date => {
                const option = document.createElement('option');
                option.value = date;
                option.textContent = date;
                releaseDateSelect.appendChild(option);
            });
        });

    form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const genre = document.getElementById('genre').value;
        const input = document.getElementById('userInput').value.trim().toLowerCase();
        const releaseDate = document.getElementById('releaseDate').value;
        const movieCountDiv = document.getElementById('movieCount');

        // Fetch movies from JSON server
        try {
            const res = await fetch('http://localhost:3000/movies');
            const movies = await res.json();

            // Filter by genre
            let filtered = genre === 'All' ? movies : movies.filter(movie => movie.genre.toLowerCase() === genre.toLowerCase());

            // Further filter by title if input is not empty
            if (input) {
                filtered = filtered.filter(movie => movie.title.toLowerCase().includes(input));
            }

            // Further filter by release date if selected
            if (releaseDate) {
                filtered = filtered.filter(movie => movie.releaseDate === releaseDate);
            }

            let displayMovies = filtered;
            // Exclude movies with releaseDate as January 1st
            displayMovies = displayMovies.filter(m => !/^\d{4}-01-01$/.test(m.releaseDate));

            // Update movie count
            movieCountDiv.innerHTML = `<strong>Found ${displayMovies.length} movie${displayMovies.length !== 1 ? 's' : ''}</strong>`;

            if (displayMovies.length === 0) {
                resultDiv.innerHTML = `<p>No movies found for genre <strong>${genre}</strong>${releaseDate ? ' on <strong>' + releaseDate + '</strong>' : ''}.</p>`;
            } else {
                resultDiv.innerHTML = `<ul>` + displayMovies.map(m => `<li><strong>${m.title}</strong> (${m.releaseDate})</li>`).join('') + `</ul>`;
            }
        } catch (err) {
            movieCountDiv.innerHTML = '';
            resultDiv.innerHTML = `<p style="color:red">Error fetching movies. Is the JSON server running?</p>`;
        }
    });
});
