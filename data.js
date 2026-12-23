// ==================== SITE CONTENT ====================
// Every project and trip on the site comes from this file. The Projects and
// Trips pages list them in the order below, and each one gets its own page
// (project.html?id=... or trip.html?id=...).
//
// To add a new one: copy an entry, give it a new `id` (lowercase, no spaces;
// it becomes the page link), fill in the text, and list its photos. The first
// photo is the cover shown on the card.

const PROJECTS = [
  {
    id: 'earningswatch',
    title: 'EarningsWatch',
    summary: 'Flags public companies whose reported profits are outrunning their cash, across 17 years of SEC filings.',
    tags: ['Airflow', 'AWS S3', 'Spark on EMR Serverless', 'Snowflake', 'dbt', 'SvelteKit'],
    link: 'https://diegofrangarcia.github.io/Earnings-Watch/',
    repo: 'https://github.com/DiegoFranGarcia/Earnings-Watch',
    description: [
      'EarningsWatch flags public companies whose reported profits are outrunning their cash. It screens 17 years of SEC filings, more than 188 million financial statement numbers, for companies whose income is rising while their operating cash flow is not, a pattern accounting research links to lower-quality earnings and later restatements.',
      'The whole pipeline runs itself every business-day morning in under 10 minutes. Airflow pulls new filings from SEC EDGAR into S3, Spark on AWS EMR Serverless converts them to Parquet, Snowflake loads them, and dbt models and tests the warehouse. A circuit breaker keeps bad data off the site, which only updates after every test passes.',
      "The public site, built with SvelteKit, includes a screener, a page for every company, restatement and filing timeliness analysis, a record of the pipeline's own runs, and SQL you can run against the data right in your browser."
    ],
    images: [
      { src: 'images/earningswatch/ew1.png', alt: 'EarningsWatch screener' },
      { src: 'images/earningswatch/ew2.png', alt: 'EarningsWatch company page' },
      { src: 'images/earningswatch/ew3.png', alt: 'EarningsWatch pipeline record' },
      { src: 'images/earningswatch/ew4.png', alt: 'EarningsWatch SQL in the browser' },
      { src: 'images/earningswatch/ew5.png', alt: 'EarningsWatch screenshot' },
      { src: 'images/earningswatch/ew6.png', alt: 'EarningsWatch screenshot' }
    ]
  },
  {
    id: 'stock-dashboard',
    title: 'Stock Dashboard',
    summary: 'An end-to-end financial analytics platform with a machine learning model that forecasts next-day stock direction.',
    tags: ['FastAPI', 'PostgreSQL', 'SQLAlchemy', 'Chart.js', 'Random Forest'],
    link: '',
    repo: '',
    description: [
      'An end-to-end financial analytics platform that integrates a machine learning prediction model to forecast next-day directional stock movement.',
      'Built with a FastAPI backend, PostgreSQL database, and real-time data caching, the dashboard displays live price data alongside ML confidence scores using Chart.js visualizations.',
      'The model uses a Random Forest classifier trained on multi-window rolling averages across 2, 5, 60, 250, and 1,000-day horizons, with over 1,000 days of historical data stored in a normalized SQLAlchemy schema.'
    ],
    images: [
      { src: 'images/stockdashboard/dash1.png', alt: 'Stock Dashboard' },
      { src: 'images/stockdashboard/dash2.png', alt: 'Stock Dashboard chart' },
      { src: 'images/stockdashboard/dash3.png', alt: 'Stock Dashboard predictions' }
    ]
  },
  {
    id: 'mlb-predictor',
    title: 'MLB Predictor',
    summary: 'My first machine learning project: a model that predicts the outcomes of Major League Baseball games.',
    tags: ['Machine Learning', 'MLB API', 'Matplotlib'],
    link: '',
    repo: '',
    description: [
      'MLB Predictor is my first Machine Learning project, where I built a model to predict the outcomes of Major League Baseball games. It extracts data from the MLB API, using team-centric stats like ERA, OPS, and WHIP to inform its predictions.',
      'This was such an enjoyable project as I explored how to manipulate and display data with different types of charts and graphs using the Matplotlib library. Pictured are some graphs I created using some of the data I extracted.'
    ],
    images: [
      { src: 'images/mlbpredictor/royals_win_pct.jpeg', alt: 'Royals win percentage chart' },
      { src: 'images/mlbpredictor/royals_era.jpeg', alt: 'Royals ERA chart' },
      { src: 'images/mlbpredictor/matrix_home.jpeg', alt: 'Home team matrix' },
      { src: 'images/mlbpredictor/matrix_away.jpeg', alt: 'Away team matrix' },
      { src: 'images/mlbpredictor/home_ops.jpeg', alt: 'Home OPS chart' },
      { src: 'images/mlbpredictor/home_era.jpeg', alt: 'Home ERA chart' },
      { src: 'images/mlbpredictor/away_ops.jpeg', alt: 'Away OPS chart' },
      { src: 'images/mlbpredictor/away_era.jpeg', alt: 'Away ERA chart' }
    ]
  },
  {
    id: 'stock-predictor',
    title: 'Stock Predictor',
    summary: 'A machine learning model that predicts whether the S&P 500 will go up or down the next day.',
    tags: ['Machine Learning', 'S&P 500', 'Backtesting'],
    link: '',
    repo: '',
    description: [
      'Stock Predictor is another Machine Learning project I built to follow and predict the S&P 500 index. So far, this project predicts if the S&P 500 will go up or down in the following day.',
      'The model uses historical price data, trading volume, and other relevant features like the rolling averages to make its predictions.',
      'I am planning to add more to this project by streaming live data and incorporating real-time predictions, not just with the S&P 500, but with many more individual stocks as well.'
    ],
    images: [
      { src: 'images/stockpredictor/import_data.jpeg', alt: 'Import data code' },
      { src: 'images/stockpredictor/sp500.jpeg', alt: 'S&P 500 chart' },
      { src: 'images/stockpredictor/train_data.jpeg', alt: 'Training code' },
      { src: 'images/stockpredictor/backtest.jpeg', alt: 'Backtest code' }
    ]
  },
  {
    id: 'quizme',
    title: 'QuizMe',
    summary: 'A lightweight quiz builder made with the MERN stack that runs entirely in the browser.',
    tags: ['MongoDB', 'Express.js', 'React', 'Node.js'],
    link: '',
    repo: '',
    description: [
      'QuizMe is a lightweight quiz-builder I developed with the MERN stack (MongoDB, Express.js, React, and Node.js) that runs entirely in the browser for a single user.',
      'It lets you design unlimited quizzes with rich-text questions and multiple answer formats, take them instantly, and receive immediate scores. Every attempt is stored in MongoDB so you can revisit past results and track your progress over time.',
      'With a responsive React interface and a clean Express API, QuizMe showcases my ability to craft a focused full-stack app that delivers a streamlined, self-contained learning tool without logins, sharing links, or external services.'
    ],
    images: [
      { src: 'images/quizmeimages/home-page.jpeg', alt: 'QuizMe home page' },
      { src: 'images/quizmeimages/create-quiz.jpeg', alt: 'Creating a quiz' },
      { src: 'images/quizmeimages/take-quiz.jpeg', alt: 'Taking a quiz' },
      { src: 'images/quizmeimages/results.jpeg', alt: 'Quiz results' }
    ]
  }
];

// Newest trip first
const TRIPS = [
  {
    id: 'cincinnati',
    title: 'Cincinnati',
    place: 'Cincinnati, Ohio',
    date: 'June 2026',
    summary: 'I moved to Cincinnati from Kansas City to start as a Software Engineer.',
    story: [
      'I moved to Cincinnati from Kansas City to start as a Software Engineer. Excited to explore and live in a new city.',
      'Pictures of what I have explored so far.'
    ],
    images: [
      { src: 'images/cincyimages/cincy1.jpeg', alt: 'Cincinnati' },
      { src: 'images/cincyimages/cincy2.jpeg', alt: 'Cincinnati' },
      { src: 'images/cincyimages/cincy3.jpeg', alt: 'Cincinnati' },
      { src: 'images/cincyimages/cincy4.jpeg', alt: 'Cincinnati' },
      { src: 'images/cincyimages/cincy5.jpeg', alt: 'Cincinnati' },
      { src: 'images/cincyimages/cincy6.jpeg', alt: 'Cincinnati' }
    ]
  },
  {
    id: 'colombia',
    title: 'Colombia',
    place: 'Cali, Colombia',
    date: 'December 2025',
    summary: 'I traveled to Cali, Colombia to explore the culture and try new foods.',
    story: [
      'I traveled to Cali, Colombia to explore the culture and try new foods. While I was there, I saw many beautiful sights and met a lot of friendly people.'
    ],
    images: [
      { src: 'images/colombiaimages/colombia1.jpeg', alt: 'Colombia' },
      { src: 'images/colombiaimages/colombia2.jpeg', alt: 'Colombia' },
      { src: 'images/colombiaimages/colombia3.jpeg', alt: 'Colombia' },
      { src: 'images/colombiaimages/colombia4.jpeg', alt: 'Colombia' },
      { src: 'images/colombiaimages/colombia5.jpeg', alt: 'Colombia' }
    ]
  },
  {
    id: 'mexico',
    title: 'Mexico',
    place: 'Mexico',
    date: 'June 2025',
    summary: "I visit Mexico often to see my family. This trip I celebrated my cousin's wedding.",
    story: [
      "I visit Mexico often, visiting my family in their small hometown. While on my trip, I celebrated my cousin's wedding and enjoyed the beach afterwards."
    ],
    images: [
      { src: 'images/mexicoimages/mexico1.jpeg', alt: 'Mexico' },
      { src: 'images/mexicoimages/mexico2.jpeg', alt: 'Mexico' },
      { src: 'images/mexicoimages/mexico3.jpeg', alt: 'Mexico' },
      { src: 'images/mexicoimages/mexico4.jpeg', alt: 'Mexico' },
      { src: 'images/mexicoimages/mexico5.jpeg', alt: 'Mexico' }
    ]
  },
  {
    id: 'las-vegas',
    title: 'Las Vegas',
    place: 'Las Vegas, Nevada',
    date: 'May 2025',
    summary: 'My first time in Las Vegas, with my friends.',
    story: [
      'Visited Las Vegas for the first time with my friends. Lost a large chunk of change in the casinos, but had a great time exploring the city and enjoying the nightlife.'
    ],
    images: [
      { src: 'images/vegasimages/vegas_photo1.jpeg', alt: 'Las Vegas' },
      { src: 'images/vegasimages/vegas_photo2.jpeg', alt: 'Las Vegas' },
      { src: 'images/vegasimages/vegas_photo3.jpeg', alt: 'Las Vegas' },
      { src: 'images/vegasimages/vegas_photo4.jpeg', alt: 'Las Vegas' }
    ]
  }
];