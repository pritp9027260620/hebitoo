import { useEffect, useRef, useState } from "react";
import {
  View, Text, ScrollView, Pressable, StyleSheet, TextInput,
  Platform, useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Head from "expo-router/head";
import Animated, {
  useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming, Easing,
} from "react-native-reanimated";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { api } from "@/src/api";
import { getUserId } from "@/src/session";

/* -------------------------------------------------------------------- */
/*  ROOT                                                                */
/* -------------------------------------------------------------------- */
export default function Landing() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  // On native, this "/" is meaningless as marketing — jump straight to app.
  useEffect(() => {
    if (Platform.OS !== "web") {
      (async () => {
        const id = await getUserId();
        router.replace(id ? "/(tabs)" : "/onboarding");
      })();
    }
  }, [router]);

  const scrollRef = useRef<ScrollView>(null);
  const scrollTo = (y: number) => scrollRef.current?.scrollTo({ y, animated: true });

  if (Platform.OS !== "web") {
    // Show a brief splash while redirecting
    return <View style={{ flex: 1, backgroundColor: colors.surface }} />;
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <Head>
        <title>Habitoo — Build habits that actually stick 🦊</title>
        <meta
          name="description"
          content="Habitoo is a gamified habit tracker app — build daily habits, earn XP, unlock badges and beat a fun alarm clock. India's most playful habit tracking app."
        />
        <meta name="keywords" content="habit tracker app, gamified habits, habit tracking app India, daily habit tracker, alarm clock app, habit builder, streak tracker" />
        <meta property="og:title" content="Habitoo — Build habits that actually stick" />
        <meta property="og:description" content="Turn your daily habits into a game you actually want to play." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://habitoo.in" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="theme-color" content="#FF6C11" />
      </Head>

      <TopNav onCta={() => router.push("/get-started")} scrollTo={scrollTo} />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        testID="landing-scroll"
      >
        <Hero isDesktop={isDesktop} onTry={() => router.push("/get-started")} />
        <ProblemStrip />
        <Features isDesktop={isDesktop} />
        <HowItWorks isDesktop={isDesktop} />
        <Testimonials isDesktop={isDesktop} />
        <ScreenshotCarousel />
        <ProgramPacks isDesktop={isDesktop} onJoin={() => router.push("/get-started")} />
        <FinalCta onTry={() => router.push("/get-started")} />
        <Footer />
      </ScrollView>
    </SafeAreaView>
  );
}

/* -------------------------------------------------------------------- */
/*  TOP NAV                                                             */
/* -------------------------------------------------------------------- */
function TopNav({ onCta, scrollTo }: { onCta: () => void; scrollTo: (y: number) => void }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  return (
    <View style={styles.nav} testID="landing-nav">
      <View style={styles.navInner}>
        <View style={styles.logoRow}>
          <Text style={styles.logoEmoji}>🦊</Text>
          <Text style={styles.logoText}>Habitoo</Text>
        </View>
        {isDesktop && (
          <View style={styles.navLinks}>
            <NavLink label="Features" onPress={() => scrollTo(900)} />
            <NavLink label="How it works" onPress={() => scrollTo(1600)} />
            <NavLink label="Programs" onPress={() => scrollTo(2700)} />
          </View>
        )}
        <Pressable style={styles.navCta} onPress={onCta} testID="nav-cta-btn">
          <Text style={styles.navCtaText}>Try Habitoo</Text>
        </Pressable>
      </View>
    </View>
  );
}

function NavLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.navLink}>
      <Text style={styles.navLinkText}>{label}</Text>
    </Pressable>
  );
}

/* -------------------------------------------------------------------- */
/*  HERO                                                                */
/* -------------------------------------------------------------------- */
function Hero({ isDesktop, onTry }: { isDesktop: boolean; onTry: () => void }) {
  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = withRepeat(
      withSequence(
        withTiming(-10, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      false
    );
  }, [bob]);
  const bobStyle = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));

  return (
    <View style={[styles.hero, isDesktop && styles.heroDesktop]} testID="hero-section">
      <View style={[styles.heroText, isDesktop && { flex: 1, paddingRight: 40 }]}>
        <View style={styles.heroBadge}>
          <Text style={styles.heroBadgeText}>🎉 A habit tracker that's actually fun</Text>
        </View>
        <Text style={[styles.heroH1, isDesktop && { fontSize: 64, lineHeight: 68 }]}>
          {"Build habits that\nactually stick."}
        </Text>
        <Text style={styles.heroSub}>
          {"Reminders, rewards, milestones, and a cheeky alarm clock that makes you earn your snooze. Habitoo turns your daily to-dos into a game you'll wanna play."}
        </Text>
        <View style={[styles.ctaRow, isDesktop && { flexDirection: "row" }]}>
          <Pressable style={styles.ctaPrimary} onPress={onTry} testID="hero-try-btn">
            <Text style={styles.ctaPrimaryText}>🚀 Try in Browser</Text>
          </Pressable>
          <Pressable style={styles.ctaSecondary} testID="hero-android-btn">
            <Text style={styles.ctaSecondaryText}>📱 Coming soon on Android</Text>
          </Pressable>
        </View>
        <View style={styles.heroTrust}>
          <Text style={styles.heroTrustText}>✨ Free forever · No sign-up needed · Made in India</Text>
        </View>
      </View>

      <Animated.View style={[styles.heroPhoneWrap, bobStyle, isDesktop && { flex: 1 }]}>
        <PhoneMockup variant="home" />
      </Animated.View>
    </View>
  );
}

/* -------------------------------------------------------------------- */
/*  PHONE MOCKUP                                                        */
/* -------------------------------------------------------------------- */
function PhoneMockup({ variant, small }: { variant: "home" | "alarm" | "rewards" | "progress"; small?: boolean }) {
  const scale = small ? 0.75 : 1;
  return (
    <View style={[styles.phone, { width: 280 * scale, height: 560 * scale }]} testID={`phone-${variant}`}>
      <View style={styles.phoneNotch} />
      <View style={styles.phoneScreen}>
        {variant === "home" && <HomePreview />}
        {variant === "alarm" && <AlarmPreview />}
        {variant === "rewards" && <RewardsPreview />}
        {variant === "progress" && <ProgressPreview />}
      </View>
    </View>
  );
}

function HomePreview() {
  return (
    <View style={{ flex: 1, padding: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
        <Text style={{ fontSize: 14, fontWeight: "900", color: colors.onSurface }}>Hey, Nova! 🦊</Text>
      </View>
      <View style={{ backgroundColor: colors.brandTertiary, borderRadius: 12, padding: 10, marginBottom: 10 }}>
        <Text style={{ fontSize: 12, fontWeight: "800", color: colors.onBrandTertiary }}>🔥 5-day streak</Text>
      </View>
      {[
        { icon: "💧", title: "Drink 8 glasses", done: true },
        { icon: "🏃", title: "Run 2km", done: true },
        { icon: "📖", title: "Read 10 pages", done: false },
      ].map((h, i) => (
        <View key={i} style={{
          flexDirection: "row", alignItems: "center", padding: 8,
          backgroundColor: colors.surfaceSecondary, borderRadius: 10, marginBottom: 6,
          borderWidth: 1, borderColor: colors.border,
        }}>
          <Text style={{ fontSize: 18, marginRight: 8 }}>{h.icon}</Text>
          <Text style={{ flex: 1, fontSize: 11, fontWeight: "700", color: colors.onSurface }}>{h.title}</Text>
          <View style={{
            width: 22, height: 22, borderRadius: 11,
            backgroundColor: h.done ? colors.success : colors.brandPrimary,
            alignItems: "center", justifyContent: "center",
          }}>
            <Text style={{ color: "#fff", fontWeight: "900", fontSize: 12 }}>{h.done ? "✓" : "○"}</Text>
          </View>
        </View>
      ))}
      <View style={{
        position: "absolute", top: 200, left: 24, right: 24,
        backgroundColor: colors.surfaceSecondary, borderRadius: 14, padding: 12,
        alignItems: "center", ...shadow.card,
      }}>
        <Text style={{ fontSize: 32 }}>🎉</Text>
        <Text style={{ fontSize: 20, fontWeight: "900", color: colors.brandPrimary }}>+10 XP</Text>
        <Text style={{ fontSize: 10, color: colors.muted, textAlign: "center", marginTop: 2 }}>
          {"Boom! Out-disciplined your bed."}
        </Text>
      </View>
    </View>
  );
}

function AlarmPreview() {
  return (
    <View style={{ flex: 1, padding: 12, backgroundColor: colors.surfaceInverse }}>
      <Text style={{ color: colors.brandSecondary, fontWeight: "800", fontSize: 12, textAlign: "center" }}>Wake up!</Text>
      <Text style={{ color: "#fff", fontSize: 42, fontWeight: "900", textAlign: "center", marginTop: 10 }}>07:00</Text>
      <View style={{ backgroundColor: colors.surfaceSecondary, borderRadius: 14, padding: 14, marginTop: 20 }}>
        <Text style={{ fontSize: 11, color: colors.muted, fontWeight: "800" }}>Solve to dismiss:</Text>
        <Text style={{ fontSize: 28, fontWeight: "900", color: colors.onSurface, marginTop: 6 }}>7 × 8 = ?</Text>
        <View style={{ marginTop: 12, backgroundColor: colors.surfaceTertiary, borderRadius: 8, padding: 10, alignItems: "center" }}>
          <Text style={{ fontSize: 18, fontWeight: "900", color: colors.onSurface }}>56</Text>
        </View>
      </View>
    </View>
  );
}

function RewardsPreview() {
  const items = [
    { e: "👣", t: "First Step", on: true },
    { e: "🔥", t: "On a Roll", on: true },
    { e: "🏆", t: "Week Warrior", on: true },
    { e: "🦸", t: "Habit Hero", on: false },
    { e: "💯", t: "Century", on: true },
    { e: "⏰", t: "Alarm Slayer", on: false },
  ];
  return (
    <View style={{ flex: 1, padding: 12 }}>
      <Text style={{ fontSize: 14, fontWeight: "900", color: colors.onSurface, marginBottom: 8 }}>🏆 Trophy Shelf</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {items.map((b, i) => (
          <View key={i} style={{
            width: "31%", aspectRatio: 1, borderRadius: 10, alignItems: "center", justifyContent: "center",
            backgroundColor: b.on ? colors.brandTertiary : colors.surfaceTertiary,
            borderWidth: 2, borderColor: b.on ? colors.brandPrimary : colors.border,
          }}>
            <Text style={{ fontSize: 26, opacity: b.on ? 1 : 0.25 }}>{b.e}</Text>
            <Text style={{ fontSize: 8, fontWeight: "900", color: b.on ? colors.onSurface : colors.muted, marginTop: 2, textAlign: "center" }}>
              {b.t}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function ProgressPreview() {
  const days = [3, 5, 2, 6, 4, 7, 5];
  const maxV = 7;
  return (
    <View style={{ flex: 1, padding: 12 }}>
      <Text style={{ fontSize: 14, fontWeight: "900", color: colors.onSurface, marginBottom: 8 }}>This week</Text>
      <View style={{ flexDirection: "row", alignItems: "flex-end", height: 140, justifyContent: "space-between" }}>
        {days.map((d, i) => (
          <View key={i} style={{ alignItems: "center", flex: 1 }}>
            <View style={{
              width: 16, height: 20 + (d / maxV) * 100,
              backgroundColor: d === maxV ? colors.brandPrimary : colors.brandSecondary,
              borderTopLeftRadius: 8, borderTopRightRadius: 8,
            }} />
            <Text style={{ fontSize: 9, marginTop: 2, color: colors.muted, fontWeight: "700" }}>{"MTWTFSS"[i]}</Text>
          </View>
        ))}
      </View>
      <View style={{ marginTop: 20, padding: 10, backgroundColor: colors.brandTertiary, borderRadius: 10 }}>
        <Text style={{ fontSize: 11, fontWeight: "800", color: colors.onBrandTertiary }}>💫 Motivation Meter</Text>
        <View style={{ marginTop: 6, height: 8, backgroundColor: "#FFF7EF", borderRadius: 4, overflow: "hidden" }}>
          <View style={{ width: "78%", height: "100%", backgroundColor: colors.brandPrimary }} />
        </View>
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------- */
/*  PROBLEM STRIP                                                       */
/* -------------------------------------------------------------------- */
function ProblemStrip() {
  return (
    <View style={styles.problemStrip} testID="problem-strip">
      <Text style={styles.problemQ}>{"Tired of habit apps that feel like homework? 😴"}</Text>
      <Text style={styles.problemA}>
        Habitoo turns your daily tasks into a game you actually want to play.
        Cheeky pop-ups, funny mascot, real streaks. No guilt trips.
      </Text>
    </View>
  );
}

/* -------------------------------------------------------------------- */
/*  FEATURES                                                            */
/* -------------------------------------------------------------------- */
const FEATURES = [
  { icon: "🎯", title: "Custom habits & tasks", desc: "Create your own goals. Set frequency, reminders, and difficulty." },
  { icon: "⏰", title: "Fun alarm clock", desc: "Solve a mini-challenge to turn off your alarm. No more sneaky snoozing." },
  { icon: "🎉", title: "Instant rewards", desc: "Earn XP, coins, and funny motivational pop-ups every time you show up." },
  { icon: "🏆", title: "Milestones & badges", desc: "Set your own milestones or use ours. Unlock badges and funny titles." },
  { icon: "🗺️", title: "Guided program packs", desc: "Weight Loss Journey, Daily Runner, Habit Reset — ready-made challenges." },
  { icon: "🔥", title: "Streak tracking", desc: "Visual streak counter + weekly progress charts to keep you honest." },
];

function Features({ isDesktop }: { isDesktop: boolean }) {
  return (
    <View style={styles.section} testID="features-section">
      <Text style={styles.eyebrow}>What's inside</Text>
      <Text style={styles.h2}>Everything you need to actually stick with it.</Text>
      <View style={[styles.featGrid, isDesktop && styles.featGridDesktop]}>
        {FEATURES.map((f, i) => (
          <View key={i} style={[styles.featCard, isDesktop && { width: "31%" }]} testID={`feature-${i}`}>
            <View style={styles.featIconBox}>
              <Text style={styles.featIcon}>{f.icon}</Text>
            </View>
            <Text style={styles.featTitle}>{f.title}</Text>
            <Text style={styles.featDesc}>{f.desc}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------- */
/*  HOW IT WORKS                                                        */
/* -------------------------------------------------------------------- */
const STEPS = [
  { n: "1", icon: "✏️", title: "Pick or create", desc: "Choose a Program Pack or design your own habits in seconds." },
  { n: "2", icon: "🔔", title: "Get nudged", desc: "Gentle reminders + a cheeky alarm clock keep you on track." },
  { n: "3", icon: "🎁", title: "Earn rewards", desc: "Complete tasks → XP → badges → milestones. Level up your life." },
];

function HowItWorks({ isDesktop }: { isDesktop: boolean }) {
  return (
    <View style={[styles.section, { backgroundColor: colors.surfaceTertiary }]} testID="how-section">
      <Text style={styles.eyebrow}>How it works</Text>
      <Text style={styles.h2}>Three steps. Tiny effort. Big vibes.</Text>
      <View style={[styles.stepsRow, isDesktop && styles.stepsRowDesktop]}>
        {STEPS.map((s, i) => (
          <View key={i} style={[styles.stepCard, isDesktop && { flex: 1 }]} testID={`step-${i}`}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepNum}>{s.n}</Text>
            </View>
            <Text style={styles.stepIcon}>{s.icon}</Text>
            <Text style={styles.stepTitle}>{s.title}</Text>
            <Text style={styles.stepDesc}>{s.desc}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------- */
/*  TESTIMONIALS                                                        */
/* -------------------------------------------------------------------- */
const REVIEWS = [
  { name: "Aditi P.", role: "Bengaluru", stars: 5, quote: "The alarm mini-challenge is chef's kiss. Actually gets me out of bed 😅" },
  { name: "Rohan K.", role: "Mumbai", stars: 5, quote: "I've tried 6 habit apps. Habitoo is the first one that made me laugh AND show up." },
  { name: "Meera S.", role: "Delhi", stars: 4, quote: "Trophy shelf hits different. Feels like Duolingo but for real life." },
];

function Testimonials({ isDesktop }: { isDesktop: boolean }) {
  return (
    <View style={styles.section} testID="testimonials-section">
      <Text style={styles.eyebrow}>Loved by early users</Text>
      <Text style={styles.h2}>Real humans. Real streaks. Real snacks.</Text>
      <View style={[styles.reviewGrid, isDesktop && styles.reviewGridDesktop]}>
        {REVIEWS.map((r, i) => (
          <View key={i} style={[styles.reviewCard, isDesktop && { flex: 1 }]} testID={`review-${i}`}>
            <Text style={styles.stars}>{"⭐".repeat(r.stars)}</Text>
            <Text style={styles.reviewQuote}>{`"${r.quote}"`}</Text>
            <View style={styles.reviewAuthor}>
              <View style={styles.reviewAvatar}>
                <Text style={styles.reviewAvatarText}>{r.name[0]}</Text>
              </View>
              <View>
                <Text style={styles.reviewName}>{r.name}</Text>
                <Text style={styles.reviewRole}>{r.role}</Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------- */
/*  SCREENSHOT CAROUSEL                                                 */
/* -------------------------------------------------------------------- */
function ScreenshotCarousel() {
  return (
    <View style={[styles.section, { paddingHorizontal: 0 }]} testID="screens-section">
      <View style={{ paddingHorizontal: spacing.lg }}>
        <Text style={styles.eyebrow}>Peek inside</Text>
        <Text style={styles.h2}>A closer look at your new habit sidekick.</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 20, paddingVertical: 20 }}
      >
        {(["home", "alarm", "rewards", "progress"] as const).map((v) => (
          <View key={v} style={styles.carouselItem}>
            <PhoneMockup variant={v} />
            <Text style={styles.carouselLabel}>
              {v === "home" ? "Today's habits" : v === "alarm" ? "Alarm challenge" : v === "rewards" ? "Trophy shelf" : "Weekly progress"}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/* -------------------------------------------------------------------- */
/*  PROGRAM PACKS                                                       */
/* -------------------------------------------------------------------- */
const PACKS = [
  { icon: "🏃", title: "Weight Loss Journey", color: "#FF6C11", desc: "A 4-week nudge toward a lighter, happier you." },
  { icon: "🏃‍♂️", title: "Daily Runner", color: "#2ECA7F", desc: "Lace up. Small runs, big wins." },
  { icon: "🔄", title: "Habit Reset", color: "#FFB822", desc: "A gentle reboot for tired routines." },
];

function ProgramPacks({ isDesktop, onJoin }: { isDesktop: boolean; onJoin: () => void }) {
  return (
    <View style={[styles.section, { backgroundColor: colors.surfaceTertiary }]} testID="programs-section">
      <Text style={styles.eyebrow}>Guided journeys</Text>
      <Text style={styles.h2}>Not sure where to start? Grab a Program Pack.</Text>
      <View style={[styles.packGrid, isDesktop && styles.packGridDesktop]}>
        {PACKS.map((p, i) => (
          <View key={i} style={[styles.packCard, { borderColor: p.color }, isDesktop && { flex: 1 }]} testID={`pack-${i}`}>
            <View style={[styles.packIconBox, { backgroundColor: p.color }]}>
              <Text style={styles.packIcon}>{p.icon}</Text>
            </View>
            <Text style={styles.packTitle}>{p.title}</Text>
            <Text style={styles.packDesc}>{p.desc}</Text>
            <Pressable style={[styles.packBtn, { backgroundColor: p.color }]} onPress={onJoin} testID={`pack-cta-${i}`}>
              <Text style={styles.packBtnText}>Join challenge 🚀</Text>
            </Pressable>
          </View>
        ))}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------- */
/*  FINAL CTA + WAITLIST                                                */
/* -------------------------------------------------------------------- */
function FinalCta({ onTry }: { onTry: () => void }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!email.includes("@")) {
      setMsg({ ok: false, text: "That doesn't look like an email 👀" });
      return;
    }
    setSending(true);
    try {
      const res: any = await api.joinWaitlist(email.trim());
      setMsg({ ok: true, text: res.message || "You're in!" });
      setEmail("");
    } catch {
      setMsg({ ok: false, text: "Hmm, that didn't work. Try again?" });
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.finalCta} testID="final-cta">
      <Text style={styles.finalEmoji}>🦊</Text>
      <Text style={styles.finalH}>Ready to make your habits fun again?</Text>
      <Text style={styles.finalSub}>
        {"Try Habitoo in your browser now, or drop your email — we'll ping you when the mobile app drops."}
      </Text>

      <Pressable style={styles.finalPrimary} onPress={onTry} testID="final-try-btn">
        <Text style={styles.finalPrimaryText}>🚀 Try Habitoo now</Text>
      </Pressable>

      <View style={styles.emailRow}>
        <TextInput
          testID="waitlist-email-input"
          style={styles.emailInput}
          placeholder="your@email.com"
          placeholderTextColor={colors.muted}
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <Pressable
          style={[styles.emailBtn, sending && { opacity: 0.6 }]}
          onPress={submit}
          disabled={sending}
          testID="waitlist-submit-btn"
        >
          <Text style={styles.emailBtnText}>{sending ? "..." : "Notify me"}</Text>
        </Pressable>
      </View>
      {msg && (
        <Text
          style={[styles.emailMsg, { color: msg.ok ? colors.success : colors.error }]}
          testID="waitlist-msg"
        >
          {msg.text}
        </Text>
      )}
    </View>
  );
}

/* -------------------------------------------------------------------- */
/*  FOOTER                                                              */
/* -------------------------------------------------------------------- */
function Footer() {
  return (
    <View style={styles.footer} testID="landing-footer">
      <View style={styles.footerTop}>
        <View style={{ flex: 1 }}>
          <View style={styles.logoRow}>
            <Text style={styles.logoEmoji}>🦊</Text>
            <Text style={[styles.logoText, { color: "#fff" }]}>Habitoo</Text>
          </View>
          <Text style={styles.footerTag}>Habits, but make it fun. Made with 🧡 in India.</Text>
        </View>
        <View style={styles.footerLinks}>
          <FooterLink label="About" />
          <FooterLink label="Privacy" />
          <FooterLink label="Contact" />
        </View>
      </View>
      <View style={styles.footerSocials}>
        <FooterSocial label="𝕏" />
        <FooterSocial label="📸" />
        <FooterSocial label="▶️" />
      </View>
      <Text style={styles.footerCopy}>© {new Date().getFullYear()} habitoo.in — All good vibes reserved.</Text>
    </View>
  );
}

function FooterLink({ label }: { label: string }) {
  return (
    <Pressable style={styles.footerLink}>
      <Text style={styles.footerLinkText}>{label}</Text>
    </Pressable>
  );
}
function FooterSocial({ label }: { label: string }) {
  return (
    <View style={styles.footerSocial}>
      <Text style={styles.footerSocialText}>{label}</Text>
    </View>
  );
}

/* -------------------------------------------------------------------- */
/*  STYLES                                                              */
/* -------------------------------------------------------------------- */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },

  /* nav */
  nav: {
    backgroundColor: "rgba(255,247,239,0.94)",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    zIndex: 10,
  },
  navInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    maxWidth: 1200,
    width: "100%",
    alignSelf: "center",
  },
  logoRow: { flexDirection: "row", alignItems: "center" },
  logoEmoji: { fontSize: 26, marginRight: 6 },
  logoText: { fontSize: 22, fontWeight: "900", color: colors.onSurface },
  navLinks: { flexDirection: "row", gap: 24 },
  navLink: { paddingVertical: 6 },
  navLinkText: { fontSize: 14, fontWeight: "700", color: colors.onSurface },
  navCta: {
    backgroundColor: colors.brandPrimary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  navCtaText: { color: "#fff", fontWeight: "900", fontSize: 13 },

  /* hero */
  hero: {
    paddingHorizontal: spacing.lg,
    paddingTop: 40,
    paddingBottom: 60,
    maxWidth: 1200,
    width: "100%",
    alignSelf: "center",
  },
  heroDesktop: { flexDirection: "row", alignItems: "center", paddingTop: 80, paddingBottom: 100 },
  heroText: { marginBottom: 40 },
  heroBadge: {
    alignSelf: "flex-start",
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
    marginBottom: 20,
  },
  heroBadgeText: { fontSize: 12, fontWeight: "800", color: colors.onBrandTertiary },
  heroH1: { fontSize: 44, lineHeight: 50, fontWeight: "900", color: colors.onSurface, letterSpacing: -1.5 },
  heroSub: {
    marginTop: 18,
    fontSize: 17,
    lineHeight: 26,
    color: colors.muted,
    fontWeight: "600",
    maxWidth: 520,
  },
  ctaRow: { marginTop: 28, gap: 12 },
  ctaPrimary: {
    backgroundColor: colors.brandPrimary,
    paddingHorizontal: 26,
    paddingVertical: 16,
    borderRadius: radius.pill,
    alignItems: "center",
    ...shadow.card,
  },
  ctaPrimaryText: { color: "#fff", fontWeight: "900", fontSize: 16 },
  ctaSecondary: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: 26,
    paddingVertical: 16,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
  },
  ctaSecondaryText: { color: colors.onSurface, fontWeight: "800", fontSize: 15 },
  heroTrust: { marginTop: 20 },
  heroTrustText: { fontSize: 12, color: colors.muted, fontWeight: "700" },
  heroPhoneWrap: { alignItems: "center" },

  /* phone mockup */
  phone: {
    backgroundColor: "#111",
    borderRadius: 40,
    padding: 8,
    ...shadow.card,
  },
  phoneNotch: {
    position: "absolute",
    top: 12,
    left: "50%",
    marginLeft: -40,
    width: 80,
    height: 22,
    borderRadius: 12,
    backgroundColor: "#111",
    zIndex: 5,
  },
  phoneScreen: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 32,
    overflow: "hidden",
  },

  /* problem strip */
  problemStrip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 48,
    backgroundColor: colors.brandPrimary,
    alignItems: "center",
  },
  problemQ: { fontSize: 22, fontWeight: "900", color: "#fff", textAlign: "center", maxWidth: 640 },
  problemA: {
    marginTop: 12,
    fontSize: 15,
    color: "#FFE1B3",
    textAlign: "center",
    lineHeight: 22,
    fontWeight: "600",
    maxWidth: 640,
  },

  /* section */
  section: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 64,
    maxWidth: 1200,
    width: "100%",
    alignSelf: "center",
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "900",
    color: colors.brandPrimary,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  h2: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "900",
    color: colors.onSurface,
    marginBottom: 32,
    maxWidth: 640,
    letterSpacing: -0.8,
  },

  /* features */
  featGrid: { gap: 16 },
  featGridDesktop: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 20 },
  featCard: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  featIconBox: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  featIcon: { fontSize: 28 },
  featTitle: { fontSize: 18, fontWeight: "900", color: colors.onSurface, marginBottom: 6 },
  featDesc: { fontSize: 14, color: colors.muted, lineHeight: 20, fontWeight: "600" },

  /* how it works */
  stepsRow: { gap: 16 },
  stepsRowDesktop: { flexDirection: "row", gap: 20 },
  stepCard: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: colors.border,
    ...shadow.soft,
  },
  stepBadge: {
    width: 36, height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
    alignItems: "center", justifyContent: "center",
    marginBottom: 12,
  },
  stepNum: { color: "#fff", fontWeight: "900", fontSize: 16 },
  stepIcon: { fontSize: 40, marginBottom: 8 },
  stepTitle: { fontSize: 18, fontWeight: "900", color: colors.onSurface, marginBottom: 6 },
  stepDesc: { fontSize: 14, color: colors.muted, lineHeight: 20, fontWeight: "600" },

  /* reviews */
  reviewGrid: { gap: 16 },
  reviewGridDesktop: { flexDirection: "row", gap: 20 },
  reviewCard: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  stars: { fontSize: 16, marginBottom: 10 },
  reviewQuote: { fontSize: 15, lineHeight: 22, color: colors.onSurface, fontWeight: "600" },
  reviewAuthor: { flexDirection: "row", alignItems: "center", marginTop: 16 },
  reviewAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.brandSecondary,
    alignItems: "center", justifyContent: "center",
    marginRight: 10,
  },
  reviewAvatarText: { fontWeight: "900", color: colors.onSurface, fontSize: 16 },
  reviewName: { fontWeight: "900", color: colors.onSurface, fontSize: 14 },
  reviewRole: { fontSize: 12, color: colors.muted, fontWeight: "700" },

  /* carousel */
  carouselItem: { alignItems: "center" },
  carouselLabel: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: "800",
    color: colors.muted,
  },

  /* packs */
  packGrid: { gap: 16 },
  packGridDesktop: { flexDirection: "row", gap: 20 },
  packCard: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 2,
    ...shadow.soft,
  },
  packIconBox: {
    width: 60, height: 60,
    borderRadius: radius.md,
    alignItems: "center", justifyContent: "center",
    marginBottom: 12,
  },
  packIcon: { fontSize: 32 },
  packTitle: { fontSize: 20, fontWeight: "900", color: colors.onSurface },
  packDesc: { fontSize: 14, color: colors.muted, fontWeight: "600", marginTop: 4, marginBottom: 16, lineHeight: 20 },
  packBtn: { paddingVertical: 12, borderRadius: radius.pill, alignItems: "center" },
  packBtnText: { color: "#fff", fontWeight: "900", fontSize: 14 },

  /* final cta */
  finalCta: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 80,
    backgroundColor: colors.surfaceInverse,
    alignItems: "center",
  },
  finalEmoji: { fontSize: 72 },
  finalH: {
    marginTop: 12,
    color: "#fff",
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "900",
    textAlign: "center",
    maxWidth: 640,
    letterSpacing: -0.8,
  },
  finalSub: {
    marginTop: 12,
    color: "#EEDDCD",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    maxWidth: 520,
    fontWeight: "600",
  },
  finalPrimary: {
    marginTop: 28,
    backgroundColor: colors.brandPrimary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: radius.pill,
  },
  finalPrimaryText: { color: "#fff", fontWeight: "900", fontSize: 16 },
  emailRow: {
    marginTop: 20,
    flexDirection: "row",
    backgroundColor: "#fff",
    padding: 6,
    borderRadius: radius.pill,
    width: "100%",
    maxWidth: 440,
  },
  emailInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.onSurface,
    fontWeight: "700",
  },
  emailBtn: {
    backgroundColor: colors.brandPrimary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  emailBtnText: { color: "#fff", fontWeight: "900", fontSize: 13 },
  emailMsg: { marginTop: 12, fontSize: 13, fontWeight: "700" },

  /* footer */
  footer: {
    padding: 40,
    paddingHorizontal: spacing.lg,
    backgroundColor: "#1E1B18",
  },
  footerTop: { flexDirection: "row", flexWrap: "wrap", gap: 20 },
  footerTag: { color: "#A69889", fontSize: 13, marginTop: 8, fontWeight: "600" },
  footerLinks: { flexDirection: "row", gap: 20 },
  footerLink: {},
  footerLinkText: { color: "#EEDDCD", fontWeight: "700", fontSize: 14 },
  footerSocials: { flexDirection: "row", gap: 12, marginTop: 24 },
  footerSocial: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "#2D2A26",
    alignItems: "center", justifyContent: "center",
  },
  footerSocialText: { color: "#fff", fontSize: 16 },
  footerCopy: {
    marginTop: 24,
    color: "#7D6F60",
    fontSize: 12,
    fontWeight: "600",
  },
});
