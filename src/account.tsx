import React, { useState } from "react";
import { Pressable, Text, TextInput, StyleSheet, View } from "react-native";
import {
  ClerkProvider,
  useAuth,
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
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.action,
        primary && { backgroundColor: "#b6eb99" },
        (pressed || disabled) && { opacity: 0.5 },
      ]}
    >
      <Text
        style={{ color: primary ? "#143626" : "#fffdf7", fontWeight: "700" }}
      >
        {title}
      </Text>
    </Pressable>
  );
}

function Login({ guest }: { guest: () => void }) {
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
          "More verification is required. Use the website or play as a guest.",
        );
        return;
      }
      const result = await attempt.finalize();
      if (result.error) setError("Sign-in could not finish. Please try again.");
    } catch {
      setError(
        "Could not connect to Clerk. Check your connection or play as a guest.",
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
      <Text style={styles.body}>
        {sent
          ? "Enter the code sent to " + email.trim() + "."
          : creating
            ? "Choose a password for your golf account. We’ll verify your email."
            : "Use the email for your existing Jinwookie Golf account. We’ll send a one-time code."}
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
          placeholderTextColor="#a2b9ae"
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
          placeholderTextColor="#a2b9ae"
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
          placeholderTextColor="#a2b9ae"
          editable={!busy}
          value={password}
          onChangeText={setPassword}
        />
      )}
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: "#ffcf87" }}>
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
      <Action title="Play as guest" onPress={guest} />
      <Text style={styles.body}>
        Rounds stay on this phone. Select guest to see rounds from the earlier
        app.
      </Text>
    </View>
  );
}

function Session({ play, guest }: { play: Play; guest: () => void }) {
  const { isSignedIn, userId, signOut } = useAuth();
  const { user } = useUser();
  const [error, setError] = useState(false);
  if (!isSignedIn || !userId) return <Login guest={guest} />;
  return play(
    userId,
    <View style={styles.panel}>
      <Text style={styles.body}>
        {user?.primaryEmailAddress?.emailAddress || "Signed in"} · Device only
      </Text>
      {error && (
        <Text style={styles.body}>
          Could not sign out. Reconnect and try again.
        </Text>
      )}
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
  const [guest, setGuest] = useState(false);
  if (guest)
    return play(
      "",
      <Action
        title="Sign in · Guest rounds stay here"
        onPress={() => setGuest(false)}
      />,
    );
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <Session play={play} guest={() => setGuest(true)} />
    </ClerkProvider>
  );
}
const styles = StyleSheet.create({
  panel: { backgroundColor: "#1c4032", borderRadius: 20, padding: 18, gap: 14 },
  title: { color: "#fffdf7", fontSize: 28, fontWeight: "800" },
  body: { color: "#d1e2d8", fontSize: 15, lineHeight: 22 },
  action: {
    backgroundColor: "#30493e",
    borderRadius: 13,
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  input: {
    backgroundColor: "#10251e",
    borderRadius: 12,
    color: "#fffdf7",
    minHeight: 52,
    fontSize: 17,
    paddingHorizontal: 14,
  },
});
