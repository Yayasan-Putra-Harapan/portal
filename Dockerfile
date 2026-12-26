# Stage 1: Base PHP 8.4 + Extensions + Nginx + Supervisor
FROM php:8.4-fpm-alpine AS php-base

RUN apk add --no-cache \
    nginx \
    supervisor \
    curl \
    libpng-dev \
    libjpeg-turbo-dev \
    freetype-dev \
    libwebp-dev \
    libzip-dev \
    zip \
    unzip \
    icu-dev \
    oniguruma-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install pdo_mysql mbstring exif pcntl bcmath gd zip intl opcache

# Stage 2: Install PHP Dependencies & Generate Wayfinder Types
FROM php-base AS composer-builder

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction

COPY . .

RUN mkdir -p \
        storage/app/public \
        storage/app/private \
        storage/framework/cache/data \
        storage/framework/cache/locks \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
        bootstrap/cache \
        resources/js/actions \
        resources/js/routes \
        resources/js/wayfinder \
    && cp .env.example .env \
    && composer dump-autoload --no-dev --optimize \
    && php artisan key:generate --ansi \
    && php artisan wayfinder:generate --with-form \
    && rm -f .env

# Stage 3: Build Frontend Assets (Inertia + React + Vite + Tailwind v4)
FROM node:22-slim AS frontend-builder

WORKDIR /app

COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .
COPY --from=composer-builder /var/www/html/resources/js ./resources/js

RUN LARAVEL_SAIL=1 npm run build

# Stage 4: Final Production Runtime
FROM php-base AS production

WORKDIR /var/www/html

COPY . .
COPY --from=composer-builder /var/www/html/vendor ./vendor
COPY --from=composer-builder /var/www/html/bootstrap/cache ./bootstrap/cache
COPY --from=frontend-builder /app/public/build ./public/build

RUN mkdir -p \
        storage/app/public \
        storage/app/private \
        storage/framework/cache/data \
        storage/framework/cache/locks \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
        bootstrap/cache \
    && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache \
    && chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache

# Tuning Worker Pool PHP-FPM
RUN sed -i 's/pm.max_children = 5/pm.max_children = 20/' /usr/local/etc/php-fpm.d/www.conf \
    && sed -i 's/pm.start_servers = 2/pm.start_servers = 5/' /usr/local/etc/php-fpm.d/www.conf \
    && sed -i 's/pm.min_spare_servers = 1/pm.min_spare_servers = 3/' /usr/local/etc/php-fpm.d/www.conf \
    && sed -i 's/pm.max_spare_servers = 3/pm.max_spare_servers = 10/' /usr/local/etc/php-fpm.d/www.conf

COPY docker/nginx.conf /etc/nginx/http.d/default.conf
COPY docker/opcache.ini /usr/local/etc/php/conf.d/opcache.ini
COPY docker/uploads.ini /usr/local/etc/php/conf.d/uploads.ini
COPY docker/supervisord.conf /etc/supervisor/conf.d/supervisord.conf

EXPOSE 80

CMD ["sh", "-c", "if [ ! -L /var/www/html/public/storage ]; then php artisan storage:link; fi && php artisan migrate --force && (php artisan portal:optimize-images || true) && php artisan optimize:clear && php artisan optimize && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache && chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache && exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf"]
