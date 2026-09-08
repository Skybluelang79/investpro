FROM php:8.2-cli
RUN apt-get update && apt-get install -y git unzip libsqlite3-dev
RUN docker-php-ext-install pdo_sqlite
WORKDIR /var/www/html
COPY composer.json composer.lock ./
RUN curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer && composer install --no-dev --no-scripts
COPY . .
RUN php artisan key:generate --force || true
EXPOSE 8000
