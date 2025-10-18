const https = require('https');
const fs = require('fs');

// Function to fetch Wikipedia page content (wikitext format)
function fetchWikipediaPage(pageTitle) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'en.wikipedia.org',
            path: `/w/api.php?action=parse&page=${encodeURIComponent(pageTitle)}&prop=wikitext&format=json`,
            headers: {
                'User-Agent': 'MovieRecommender/1.0 (Educational Project)'
            }
        };
        
        https.get(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);
                    const wikitext = json.parse?.wikitext?.['*'] || '';
                    resolve(wikitext);
                } catch (err) {
                    reject(err);
                }
            });
        }).on('error', reject);
    });
}

// Function to parse movie data from Wikipedia wikitext
function parseMovies(wikitext, year) {
    const movies = [];
    const lines = wikitext.split('\n');
    
    const genreKeywords = {
        'comedy': 'Comedy',
        'action': 'Action',
        'adventure': 'Action',
        'romance': 'Romance',
        'romantic': 'Romance',
        'crime': 'Crime',
        'thriller': 'Thrill',
        'horror': 'Gore',
        'gore': 'Gore',
        'drama': 'Drama',
        'sci-fi': 'Action',
        'science fiction': 'Action',
        'animated': 'Comedy',
        'animation': 'Comedy'
    };
    
    const seenTitles = new Set();
    
    // Parse wikitext - look for movie links in format [[Movie Title]]
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Skip certain sections
        if (line.includes('==See also==') || line.includes('==References==') || 
            line.includes('==External links==') || line.includes('==Notes==')) {
            break;
        }
        
        // Look for wikilinks [[Title]] or [[Title|Display]]
        const linkMatches = line.matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g);
        
        for (const match of linkMatches) {
            let title = match[1].trim();
            
            // Skip if it's not a film-related link
            const titleLower = title.toLowerCase();
            const skipKeywords = ['list of', 'ceremony', 'festival', 'academy', 'awards', 
                                 'pictures', 'studios', 'production', 'entertainment', 
                                 'television', 'company', 'metro-goldwyn', 'centennial',
                                 'warner bros', 'paramount', 'universal', 'disney', 
                                 'sony', 'netflix', 'amazon', 'apple', 'hulu', 'hbo',
                                 'franchise', 'magazine', 'reporter', 'weekly', 'network',
                                 'guild', 'association', 'institute', 'foundation',
                                 'sag-aftra', 'producers guild', 'billboard', 'variety'];
            
            const nonMovieWords = ['london', 'paris', 'new york', 'tokyo', 'berlin',
                                   'hollywood', 'broadway', 'musical', 'magazine'];
            
            if (title.includes(':') || // Namespace links like File:, Category:
                title.match(/^\d{4}$/) || // Just years
                title.match(/^\d/) || // Starts with number
                skipKeywords.some(keyword => titleLower.includes(keyword)) ||
                nonMovieWords.includes(titleLower) ||
                titleLower === 'film' ||
                title.length < 3 || 
                title.length > 80) {
                continue;
            }
            
            // Clean up title
            title = title.replace(/\(film\)/gi, '').trim();
            title = title.replace(/\(\d{4}\)/g, '').trim(); // Remove year in parentheses
            
            // Skip duplicates
            if (seenTitles.has(title.toLowerCase())) {
                continue;
            }
            seenTitles.add(title.toLowerCase());
            
            // Try to detect genre from context (look at surrounding text)
            let genre = 'Drama'; // default
            const contextLines = lines.slice(Math.max(0, i-2), Math.min(lines.length, i+3)).join(' ').toLowerCase();
            
            for (const [keyword, genreName] of Object.entries(genreKeywords)) {
                if (contextLines.includes(keyword)) {
                    genre = genreName;
                    break;
                }
            }
            
            // Try to extract date from the same line or nearby
            let month = '01';
            let day = '01';
            const dateMatch = line.match(/(\w+)\s+(\d{1,2})/i) || contextLines.match(/(\w+)\s+(\d{1,2})/i);
            if (dateMatch) {
                month = getMonthNumber(dateMatch[1]);
                const dayNum = parseInt(dateMatch[2]);
                if (dayNum >= 1 && dayNum <= 31) {
                    day = dateMatch[2].padStart(2, '0');
                }
            }
            
            const releaseDate = `${year}-${month}-${day}`;
            
            movies.push({
                title: title,
                genre: genre,
                releaseDate: releaseDate
            });
        }
    }
    
    console.log(`  Found ${movies.length} movies for ${year}`);
    return movies;
}

// Helper to convert month name to number
function getMonthNumber(dateStr) {
    const months = {
        'january': '01', 'february': '02', 'march': '03', 'april': '04',
        'may': '05', 'june': '06', 'july': '07', 'august': '08',
        'september': '09', 'october': '10', 'november': '11', 'december': '12',
        'jan': '01', 'feb': '02', 'mar': '03', 'apr': '04',
        'jun': '06', 'jul': '07', 'aug': '08', 'sep': '09',
        'oct': '10', 'nov': '11', 'dec': '12'
    };
    
    const lower = dateStr.toLowerCase();
    for (const [name, num] of Object.entries(months)) {
        if (lower.includes(name)) return num;
    }
    return '01';
}

// Main function
async function fetchAndSaveMovies() {
    console.log('Fetching movies from Wikipedia...');
    
    try {
        const movies = [];
        
        // Fetch 2024 movies
        console.log('Fetching 2024 movies...');
        const wikitext2024 = await fetchWikipediaPage('2024 in film');
        const movies2024 = parseMovies(wikitext2024, 2024);
        movies.push(...movies2024);
        
        // Fetch 2025 movies
        console.log('Fetching 2025 movies...');
        const wikitext2025 = await fetchWikipediaPage('2025 in film');
        const movies2025 = parseMovies(wikitext2025, 2025);
        movies.push(...movies2025);
        
        // Re-assign IDs
        movies.forEach((movie, index) => {
            movie.id = index + 1;
        });
        
        // Save to db.json
        const dbData = { movies: movies };
        fs.writeFileSync('db.json', JSON.stringify(dbData, null, 2));
        
        console.log(` Successfully saved ${movies.length} movies to db.json`);
        console.log('Sample entries:', movies.slice(0, 3));
        
    } catch (error) {
        console.error(' Error fetching movies:', error.message);
    }
}

// Run the script
fetchAndSaveMovies();
