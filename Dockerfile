FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
COPY assets.zip.part-* ./
RUN cat assets.zip.part-* > assets.zip && unzip -o -q assets.zip && rm assets.zip assets.zip.part-*
ENV NODE_ENV=production DATA_DIR=/data
EXPOSE 3000
CMD ["node", "server.js"]
