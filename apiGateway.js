// apiGateway.js
const express = require('express');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express4');
const cors = require('cors');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const fs = require('fs');

const movieProtoPath = 'movie.proto';
const tvShowProtoPath = 'tvShow.proto';

const resolvers = require('./resolvers');
const typeDefs = fs.readFileSync('./schema.gql', 'utf8');

const app = express();
app.use(cors());
app.use(express.json());

const movieProtoDefinition = protoLoader.loadSync(movieProtoPath, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const tvShowProtoDefinition = protoLoader.loadSync(tvShowProtoPath, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const movieProto = grpc.loadPackageDefinition(movieProtoDefinition).movie;
const tvShowProto = grpc.loadPackageDefinition(tvShowProtoDefinition).tvShow;

// ─── MOVIES REST ROUTES ───────────────────────────────────────────────────────

// GET all movies
app.get('/movies', (req, res) => {
  const client = new movieProto.MovieService('localhost:50051', grpc.credentials.createInsecure());
  client.searchMovies({}, (err, response) => {
    if (err) return res.status(500).send(err);
    res.json(response.movies);
  });
});

// GET movie by id
app.get('/movies/:id', (req, res) => {
  const client = new movieProto.MovieService('localhost:50051', grpc.credentials.createInsecure());
  client.getMovie({ movie_id: req.params.id }, (err, response) => {
    if (err) return res.status(500).send(err);
    res.json(response.movie);
  });
});

// POST create movie
app.post('/movies', (req, res) => {
  const client = new movieProto.MovieService('localhost:50051', grpc.credentials.createInsecure());
  const { title, description } = req.body;
  client.createMovie({ title, description }, (err, response) => {
    if (err) return res.status(500).send(err);
    res.status(201).json(response.movie);
  });
});

// PUT update movie
app.put('/movies/:id', (req, res) => {
  const client = new movieProto.MovieService('localhost:50051', grpc.credentials.createInsecure());
  const { title, description } = req.body;
  client.updateMovie({ movie_id: req.params.id, title, description }, (err, response) => {
    if (err) return res.status(500).send(err);
    res.json(response.movie);
  });
});

// DELETE movie
app.delete('/movies/:id', (req, res) => {
  const client = new movieProto.MovieService('localhost:50051', grpc.credentials.createInsecure());
  client.deleteMovie({ movie_id: req.params.id }, (err, response) => {
    if (err) return res.status(500).send(err);
    res.json({ message: response.message });
  });
});

// ─── TV SHOWS REST ROUTES ─────────────────────────────────────────────────────

// GET all tv shows
app.get('/tvshows', (req, res) => {
  const client = new tvShowProto.TVShowService('localhost:50052', grpc.credentials.createInsecure());
  client.searchTvshows({}, (err, response) => {
    if (err) return res.status(500).send(err);
    res.json(response.tv_shows);
  });
});

// GET tv show by id
app.get('/tvshows/:id', (req, res) => {
  const client = new tvShowProto.TVShowService('localhost:50052', grpc.credentials.createInsecure());
  client.getTvshow({ tv_show_id: req.params.id }, (err, response) => {
    if (err) return res.status(500).send(err);
    res.json(response.tv_show);
  });
});

// POST create tv show
app.post('/tvshows', (req, res) => {
  const client = new tvShowProto.TVShowService('localhost:50052', grpc.credentials.createInsecure());
  const { title, description } = req.body;
  client.createTvshow({ title, description }, (err, response) => {
    if (err) return res.status(500).send(err);
    res.status(201).json(response.tv_show);
  });
});

// PUT update tv show
app.put('/tvshows/:id', (req, res) => {
  const client = new tvShowProto.TVShowService('localhost:50052', grpc.credentials.createInsecure());
  const { title, description } = req.body;
  client.updateTvshow({ tv_show_id: req.params.id, title, description }, (err, response) => {
    if (err) return res.status(500).send(err);
    res.json(response.tv_show);
  });
});

// DELETE tv show
app.delete('/tvshows/:id', (req, res) => {
  const client = new tvShowProto.TVShowService('localhost:50052', grpc.credentials.createInsecure());
  client.deleteTvshow({ tv_show_id: req.params.id }, (err, response) => {
    if (err) return res.status(500).send(err);
    res.json({ message: response.message });
  });
});

// ─── GRAPHQL ──────────────────────────────────────────────────────────────────

const apolloServer = new ApolloServer({ typeDefs, resolvers });
apolloServer.start().then(() => {
  app.use('/graphql', expressMiddleware(apolloServer));
  console.log('GraphQL endpoint ready at http://localhost:3000/graphql');
});

// ─── START ────────────────────────────────────────────────────────────────────

const port = 3000;
app.listen(port, () => {
  console.log(`API Gateway running on port ${port}`);
});
