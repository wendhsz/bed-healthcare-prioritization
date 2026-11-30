# Use the lightweight official Nginx Alpine image
FROM nginx:alpine

# Copy your static site files into Nginx's default web directory
COPY ./site /usr/share/nginx/html

# Document that the container listens on port 80
EXPOSE 80