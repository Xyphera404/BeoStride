FROM php:8.3-fpm-alpine
RUN docker-php-ext-install pdo_mysql \
 && php -r 'exit(function_exists("mb_strtolower") && extension_loaded("pdo_mysql") ? 0 : 1);'
COPY docker/php/zzz-env.conf /usr/local/etc/php-fpm.d/zzz-env.conf
COPY backend/php/ /var/www/html/
RUN chown -R www-data:www-data /var/www/html
USER www-data
EXPOSE 9000
