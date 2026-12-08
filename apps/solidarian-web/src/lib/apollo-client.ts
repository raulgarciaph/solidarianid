'use client';

import {
  ApolloClient,
  InMemoryCache,
  createHttpLink,
  split,
} from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { getMainDefinition } from '@apollo/client/utilities';
import { createClient } from 'graphql-ws';
import { store } from '@/store/store';

const GATEWAY_HTTP =
  process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? 'http://localhost:3001/graphql';

const GATEWAY_WS =
  process.env.NEXT_PUBLIC_API_GATEWAY_WS_URL ?? 'ws://localhost:3001/graphql';

const httpLink = createHttpLink({ uri: GATEWAY_HTTP });

const authLink = setContext((_, { headers }) => {
  const token = store.getState().auth.token;
  return {
    headers: {
      ...headers,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  };
});

const wsLink = new GraphQLWsLink(
  createClient({
    url: GATEWAY_WS,
    connectionParams: () => {
      const token = store.getState().auth.token;
      return token ? { authorization: `Bearer ${token}` } : {};
    },
  }),
);

const splitLink = split(
  ({ query }) => {
    const def = getMainDefinition(query);
    return (
      def.kind === 'OperationDefinition' && def.operation === 'subscription'
    );
  },
  wsLink,
  authLink.concat(httpLink),
);

export const apolloClient = new ApolloClient({
  link: splitLink,
  cache: new InMemoryCache(),
});
