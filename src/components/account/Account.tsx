import { continueWithGoogle } from "./google";
import { themed, useColors } from "../shared/theme";
import React, { useState } from "react";
import { Pressable, Text, TextInput, StyleSheet, View } from "react-native";
import {
  ClerkProvider,
  useAuth,
  useSSO,
  useSignIn,
  useSignUp,
  useUser,
} from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";

// This public client identifier matches the web app's Clerk instance.
const publishableKey =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ||
  "pk_test_ZGVzaXJlZC1jcmF3ZGFkLTk3LmNsZXJrLmFjY291bnRzLmRldiQ";

type Play = (owner: string, account: React.ReactNode) => React.ReactNode;
function Action({
  title,
  onPress,
  disabled = false,
  primary = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.action,
        primary && { backgroundColor: colors.primary },
        (pressed || disabled) && { opacity: 0.5 },
      ]}
    >
      <Text
        style={{
          color: primary ? colors.onPrimary : colors.text,
          fontWeight: "700",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}

function Login() {
  const styles = useStyles();
  const colors = useColors();
  const { startSSOFlow } = useSSO();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const [creating, setCreating] = useState(false);
  const [password, setPassword] = useState("");
  const { isLoaded } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function google() {
    if (busy || !isLoaded) return;
    setBusy(true);
    setError("");
    try {
      if ((await continueWithGoogle(startSSOFlow)) === "incomplete") {
        setError(
          "Google sign-in didn’t finish. Try again or continue with email.",
        );
      }
    } catch {
      setError("Couldn’t connect to Google. Try again or continue with email.");
    } finally {
      setBusy(false);
    }
  }
  async function submit(resend = false) {
    if (busy || !isLoaded || !signIn || !signUp) return;
    setBusy(true);
    setError("");
    try {
      const emailAddress = email.trim();
      if (!sent || resend) {
        if (creating && !sent) {
          const started = await signUp.password({ emailAddress, password });
          if (started.error) {
            setError(
              started.error.longMessage ||
                "Check your email address and password, or sign in if you already have an account.",
            );
            return;
          }
          setPassword("");
          setSent(true);
        }
        const { error } = creating
          ? await signUp.verifications.sendEmailCode()
          : await signIn.emailCode.sendCode({ emailAddress });
        if (error) {
          setError(
            error.longMessage ||
              "Could not send a code. Check your email address and try again.",
          );
          return;
        }
        setSent(true);
        setCode("");
        return;
      }
      const { error } = creating
        ? await signUp.verifications.verifyEmailCode({ code })
        : await signIn.emailCode.verifyCode({ code });
      if (error) {
        setError(
          "That code could not be verified. Check it or request a new one.",
        );
        return;
      }
      const attempt = creating ? signUp : signIn;
      if (attempt.status !== "complete") {
        setError(
          "More verification is required. Use the website to complete verification.",
        );
        return;
      }
      const result = await attempt.finalize();
      if (result.error) setError("Sign-in could not finish. Please try again.");
    } catch {
      setError(
        "Could not connect to Clerk. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={styles.panel}>
      <Text style={styles.title}>
        {sent ? "Check your email" : creating ? "Create account" : "Sign in"}
      </Text>
      {!sent && (
        <>
          <Action
            title="Continue with Google"
            disabled={busy || !isLoaded}
            onPress={google}
          />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View
              style={{ height: 1, flex: 1, backgroundColor: colors.border }}
            />
            <Text style={styles.body}>or use email</Text>
            <View
              style={{ height: 1, flex: 1, backgroundColor: colors.border }}
            />
          </View>
        </>
      )}
      <Text style={styles.body}>
        {sent
          ? "Enter the code sent to " + email.trim() + "."
          : creating
            ? "Choose a password for your golf account. We’ll verify your email."
            : "We’ll email you a one-time sign-in code."}
      </Text>
      {sent ? (
        <TextInput
          key="code"
          accessibilityLabel="Verification code"
          keyboardType="number-pad"
          autoComplete="sms-otp"
          autoFocus
          style={styles.input}
          placeholder="6-digit code"
          placeholderTextColor={colors.placeholder}
          editable={!busy}
          value={code}
          onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
        />
      ) : (
        <TextInput
          key="email"
          accessibilityLabel="Email address"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          style={styles.input}
          placeholder="Email address"
          placeholderTextColor={colors.placeholder}
          editable={!busy}
          value={email}
          onChangeText={setEmail}
        />
      )}
      {creating && !sent && (
        <TextInput
          accessibilityLabel="New password"
          secureTextEntry
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
          placeholder="New password"
          placeholderTextColor={colors.placeholder}
          editable={!busy}
          value={password}
          onChangeText={setPassword}
        />
      )}
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: colors.warning }}>
          {error}
        </Text>
      )}
      <Action
        primary
        title={
          !isLoaded
            ? "Connecting…"
            : busy
              ? "Please wait…"
              : sent
                ? "Verify and sign in"
                : creating
                  ? "Create account"
                  : "Send code"
        }
        onPress={() => submit()}
        disabled={
          !isLoaded ||
          busy ||
          (sent
            ? code.length !== 6
            : !email.trim().includes("@") || (creating && !password))
        }
      />
      {sent && (
        <Action
          title="Resend code"
          disabled={busy}
          onPress={() => submit(true)}
        />
      )}
      <Action
        title={
          sent
            ? "Start over"
            : creating
              ? "Already registered? Sign in"
              : "Create account"
        }
        disabled={busy || !isLoaded}
        onPress={() => {
          setError("");
          setCode("");
          setPassword("");
          if (!sent) setCreating(!creating);
          setSent(false);
        }}
      />
      <Text style={styles.body}>
        Rounds and shot positions sync to your account. Walks and steps stay on
        this phone.
      </Text>
    </View>
  );
}

function Session({ play }: { play: Play }) {
  const styles = useStyles();
  const { isLoaded, isSignedIn, userId, signOut } = useAuth();
  const { user } = useUser();
  const [error, setError] = useState(false);
  if (!isLoaded || !isSignedIn || !userId) return <Login />;
  return play(
    userId,
    <View style={styles.profile}>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} ellipsizeMode="middle" style={styles.body}>
          {user?.primaryEmailAddress?.emailAddress || "Signed in"}
        </Text>
        {error && (
          <Text style={styles.body}>
            Could not sign out. Reconnect and try again.
          </Text>
        )}
      </View>
      <Action
        title="Sign out"
        onPress={async () => {
          try {
            await signOut();
          } catch {
            setError(true);
          }
        }}
      />
    </View>,
  );
}

export function Account({ play }: { play: Play }) {
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <Session play={play} />
    </ClerkProvider>
  );
}
const useStyles = themed((colors) =>
  StyleSheet.create({
    profile: { flexDirection: "row", alignItems: "center", gap: 12 },
    panel: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 18,
      gap: 14,
    },
    title: { color: colors.text, fontSize: 28, fontWeight: "800" },
    body: { color: colors.muted, fontSize: 15, lineHeight: 22 },
    action: {
      backgroundColor: colors.secondary,
      borderRadius: 13,
      minHeight: 48,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 12,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      borderRadius: 12,
      color: colors.text,
      minHeight: 52,
      fontSize: 17,
      paddingHorizontal: 14,
    },
  }),
);
