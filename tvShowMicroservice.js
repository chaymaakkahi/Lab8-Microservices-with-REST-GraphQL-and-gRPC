// tvShowMicroservice.js
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const tvShowProtoPath = 'tvShow.proto';
const tvShowProtoDefinition = protoLoader.loadSync(tvShowProtoPath, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const tvShowProto = grpc.loadPackageDefinition(tvShowProtoDefinition).tvShow;

// In-memory database
let tvShows = [
  { id: '1', title: 'Breaking Bad', description: 'A chemistry teacher turned methamphetamine manufacturer.' },
  { id: '2', title: 'Game of Thrones', description: 'Noble families fight for control of the Iron Throne.' },
  { id: '3', title: 'Stranger Things', description: 'Kids uncover supernatural mysteries in their small town.' },
];
let nextId = 4;

const tvShowService = {
  getTvshow: (call, callback) => {
    const tv_show = tvShows.find(s => s.id === call.request.tv_show_id);
    if (!tv_show) {
      return callback({ code: grpc.status.NOT_FOUND, message: 'TV Show not found' });
    }
    callback(null, { tv_show });
  },

  searchTvshows: (call, callback) => {
    const { query } = call.request;
    const result = query
      ? tvShows.filter(s => s.title.toLowerCase().includes(query.toLowerCase()))
      : tvShows;
    callback(null, { tv_shows: result });
  },

  createTvshow: (call, callback) => {
    const { title, description } = call.request;
    const tv_show = { id: String(nextId++), title, description };
    tvShows.push(tv_show);
    callback(null, { tv_show });
  },

  updateTvshow: (call, callback) => {
    const { tv_show_id, title, description } = call.request;
    const index = tvShows.findIndex(s => s.id === tv_show_id);
    if (index === -1) {
      return callback({ code: grpc.status.NOT_FOUND, message: 'TV Show not found' });
    }
    tvShows[index] = { id: tv_show_id, title, description };
    callback(null, { tv_show: tvShows[index] });
  },

  deleteTvshow: (call, callback) => {
    const { tv_show_id } = call.request;
    const index = tvShows.findIndex(s => s.id === tv_show_id);
    if (index === -1) {
      return callback({ code: grpc.status.NOT_FOUND, message: 'TV Show not found' });
    }
    tvShows.splice(index, 1);
    callback(null, { message: `TV Show ${tv_show_id} deleted successfully` });
  },
};

const server = new grpc.Server();
server.addService(tvShowProto.TVShowService.service, tvShowService);

const port = 50052;
server.bindAsync(`0.0.0.0:${port}`, grpc.ServerCredentials.createInsecure(), (err, port) => {
  if (err) {
    console.error('Server Link Failed:', err);
    return;
  }
  server.start();
  console.log(`TV Shows microservice running on port ${port}`);
});
