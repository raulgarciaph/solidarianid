"use client";

import { ApolloProvider } from "@apollo/client";
import { Provider as ReduxProvider } from "react-redux";
import { ThemeProvider } from "next-themes";
import { apolloClient } from "./apollo-client";
import { store } from "@/store/store";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <ReduxProvider store={store}>
        <ApolloProvider client={apolloClient}>{children}</ApolloProvider>
      </ReduxProvider>
    </ThemeProvider>
  );
}
