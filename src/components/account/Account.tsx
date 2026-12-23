import React from "react";
import { ClerkProvider } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";

// This public client identifier matches the web app's Clerk instance.
const publishableKey =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ||
  "pk_test_ZGVzaXJlZC1jcmF3ZGFkLTk3LmNsZXJrLmFjY291bnRzLmRldiQ";

export function Account({ children }: React.PropsWithChildren) {
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      {children}
    </ClerkProvider>
  );
}
