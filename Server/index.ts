import * as environment from './environment.js';

import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ApolloServer } from '@apollo/server';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import { expressMiddleware } from '@as-integrations/express5';
import express from 'express';
import { useServer } from 'graphql-ws/use/ws';
import mongoose from 'mongoose';
import { WebSocketServer, type VerifyClientCallbackSync } from 'ws';

import * as accounts from './accounts.js';
import * as clientKey from './client-key.js';
import * as notices from './notices.js';
import { precompressed } from './precompressed.js';
import * as push from './push.js';
import { schema, type Context } from './schema.js';
import { ownerOf } from './visitor.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const DIST = path.join(root, 'Client/dist');

const app = express();
const httpServer = createServer(app);
const sockets = new WebSocketServer({
  server: httpServer,
  path: '/api',
  verifyClient: ({ req }: Parameters<VerifyClientCallbackSync>[0]) => {
    return clientKey.matches(req);
  },
});
const cleanup = useServer<Record<string, unknown>>(
  {
    schema,
    context: (context): Context => {
      return {
        owner: ownerOf(
          context.extra.request.headers.cookie ??
            (typeof context.connectionParams?.cookie === 'string'
              ? context.connectionParams.cookie
              : undefined)
        ),
      };
    },
  },
  sockets
);

const server = new ApolloServer<Context>({
  schema,
  introspection: process.env.GRAPHQL_INTROSPECTION === 'true',
  plugins: [
    ApolloServerPluginDrainHttpServer({ httpServer }),
    {
      serverWillStart: async () => {
        return {
          drainServer: async () => {
            await cleanup.dispose();
          },
        };
      },
    },
  ],
});

async function start() {
  await mongoose.connect(environment.MONGODB_ATLAS_URI, {
    dbName: environment.MONGODB_DATABASE,
    retryWrites: true,
    w: 'majority',
  });
  await server.start();

  // Pub/Sub pushes each notice here. Any answer but 2xx makes it retry, so a notice that can never apply is acknowledged and logged.
  app.post(
    '/internal/notices',
    push.check,
    express.json(),
    async (request, response) => {
      const data = request.body?.message?.data;
      let notice: unknown;

      try {
        notice = JSON.parse(
          Buffer.from(String(data), 'base64').toString('utf8')
        );
      } catch {
        notice = undefined;
      }

      if (!notices.isNotice(notice)) {
        console.warn('[Notices] dropped a notice it could not read');
        response.status(204).end();
        return;
      }

      await notices.apply(notice);
      response.status(204).end();
    }
  );

  app.post(
    '/internal/accounts/deleted',
    push.check,
    express.json(),
    accounts.deleted
  );

  app.use(clientKey.check);

  app.get('/health', (_request, response) => {
    response.json({
      status: mongoose.connection.readyState === 1 ? 'ok' : 'unavailable',
    });
  });

  app.use(
    '/api',
    express.json({ limit: '1mb' }),
    expressMiddleware(server, {
      context: async ({ req }): Promise<Context> => {
        return { owner: ownerOf(req.headers.cookie) };
      },
    })
  );

  app.get('/client/@mf-types.zip', (_request, response) => {
    response.sendFile(path.join(DIST, '@mf-types.zip'));
  });

  app.use(
    '/client',
    precompressed(DIST),
    express.static(DIST, {
      setHeaders(response, file) {
        response.setHeader(
          'Cache-Control',
          file.includes('/assets/')
            ? 'public, max-age=31536000, immutable'
            : 'no-cache'
        );
      },
    })
  );

  httpServer.listen(environment.PORT, () => {
    console.log(`Notifications on ${environment.PORT}`);
  });
}

void start();
