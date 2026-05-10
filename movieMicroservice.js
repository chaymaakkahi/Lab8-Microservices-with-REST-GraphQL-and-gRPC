// movieMicroservice.js
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const movieProtoPath = 'movie.proto';
const movieProtoDefinition = protoLoader.loadSync(movieProtoPath, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const movieProto = grpc.loadPackageDefinition(movieProtoDefinition).movie;

// In-memory database
let movies = [
  { id: '1', title: 'Inception', description: 'A thief who enters the dreams of others to steal secrets.' },
  { id: '2', title: 'Interstellar', description: 'A team of explorers travel through a wormhole in space.' },
  { id: '3', title: 'The Dark Knight', description: 'Batman faces the Joker, a criminal mastermind.' },
];
let nextId = 4;

const movieService = {
  getMovie: (call, callback) => {
    const movie = movies.find(m => m.id === call.request.movie_id);
    if (!movie) {
      return callback({ code: grpc.status.NOT_FOUND, message: 'Movie not found' });
    }
    callback(null, { movie });
  },

  searchMovies: (call, callback) => {
    const { query } = call.request;
    const result = query
      ? movies.filter(m => m.title.toLowerCase().includes(query.toLowerCase()))
      : movies;
    callback(null, { movies: result });
  },

  createMovie: (call, callback) => {
    const { title, description } = call.request;
    const movie = { id: String(nextId++), title, description };
    movies.push(movie);
    callback(null, { movie });
  },

  updateMovie: (call, callback) => {
    const { movie_id, title, description } = call.request;
    const index = movies.findIndex(m => m.id === movie_id);
    if (index === -1) {
      return callback({ code: grpc.status.NOT_FOUND, message: 'Movie not found' });
    }
    movies[index] = { id: movie_id, title, description };
    callback(null, { movie: movies[index] });
  },

  deleteMovie: (call, callback) => {
    const { movie_id } = call.request;
    const index = movies.findIndex(m => m.id === movie_id);
    if (index === -1) {
      return callback({ code: grpc.status.NOT_FOUND, message: 'Movie not found' });
    }
    movies.splice(index, 1);
    callback(null, { message: `Movie ${movie_id} deleted successfully` });
  },
};

const server = new grpc.Server();
server.addService(movieProto.MovieService.service, movieService);

const port = 50051;
server.bindAsync(`0.0.0.0:${port}`, grpc.ServerCredentials.createInsecure(), (err, port) => {
  if (err) {
    console.error('Server Link Failed:', err);
    return;
  }
  server.start();
  console.log(`Movies microservice running on port ${port}`);
});
