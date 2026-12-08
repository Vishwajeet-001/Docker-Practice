# Good Goods shopping app

A small MERN shopping app served from one container. The React storefront is built into static assets, Express serves the UI and API on port `3000`, and MongoDB runs locally inside the same container.

## Run with Docker

From this directory, build the image:

```sh
docker build -t shopping-app .
```

Run the app and persist MongoDB data in a named volume:

```sh
docker run -d --name shopping-app -p 3000:3000 -e PORT=3000 -e MONGO_URI=mongodb://127.0.0.1:27017/shopping -v shopping-data:/data/db shopping-app
```

Open [http://localhost:3000](http://localhost:3000). Check the API and database connection with:

```sh
curl http://localhost:3000/api/health
curl http://localhost:3000/api/products
```

The first successful start seeds a few sample products. Orders submitted from the bag are stored in MongoDB. Only the web port is published; MongoDB is bound to the container's loopback interface.

To stop and remove the container while keeping its database volume:

```sh
docker stop shopping-app
docker rm shopping-app
```

## Environment

`PORT` defaults to `3000`. `MONGO_URI` defaults to the MongoDB process inside this container. Override either with `docker run -e NAME=value`. Do not expose port `27017` publicly.
