FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
COPY assets.zip ./
RUN unzip -o -q assets.zip && rm assets.zip
ENV NODE_ENV=production DATA_DIR=/data
EXPOSE 3000
CMD ["node", "server.js"]
