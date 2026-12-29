import { withLambda } from '@netlify/aws-lambda-compat';
import { getStore } from '@netlify/blobs';
import serverless from 'serverless-http';
import wedding from '../../config/wedding.json' with { type: 'json' };
import { createApp } from '../../server/app.js';

let handler;

// Created on the first request, because the store's credentials only exist by then.
function createHandler() {
  return serverless(createApp({
    store: getStore({ name: 'wedding', consistency: 'strong' }),
    wedding,
    dashboardPassword: process.env.DASHBOARD_PASSWORD,
    secureCookie: true,
  }));
}

export default withLambda((event, context) => {
  handler ??= createHandler();
  return handler(event, context);
});

export const config = {
  path: '/api/*',
  // Generous, because guests on one mobile network can share an address.
  rateLimit: { windowLimit: 100, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
