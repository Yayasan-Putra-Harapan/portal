{{-- Berdiri sendiri: tanpa database, sesi, dan aset Vite, karena salah satunya bisa jadi penyebab gangguan. --}}
<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="robots" content="noindex">
        <title>{{ $title }} - Putra Harapan</title>
        <link rel="icon" href="/favicon.ico">
        <style>
            * { box-sizing: border-box; margin: 0; }
            body {
                display: flex;
                min-height: 100vh;
                flex-direction: column;
                justify-content: center;
                gap: 1.5rem;
                padding: 2rem clamp(1.25rem, 8vw, 8rem);
                background: #0a5bc4;
                color: #fff;
                font: 1.125rem/1.6 'Alexandria', 'Instrument Sans', system-ui, sans-serif;
            }
            img { width: 4rem; height: 4rem; border-radius: 0.75rem; }
            h1 { max-width: 16ch; font-size: clamp(2.3rem, 6vw, 4.5rem); line-height: 1.08; letter-spacing: -0.025em; }
            p { max-width: 36rem; }
            a {
                align-self: flex-start;
                border-radius: 0.75rem;
                background: #ffc21a;
                color: #0a2350;
                padding: 1rem 1.5rem;
                font-weight: 600;
                text-decoration: none;
            }
            a:hover { text-decoration: underline; }
        </style>
    </head>
    <body>
        <img src="/img/logo-yayasan.jpg" alt="Logo Yayasan Putra Harapan">
        <h1>{{ $title }}.</h1>
        <p>{{ $message }}</p>
        <a href="/">Kembali ke beranda</a>
    </body>
</html>
