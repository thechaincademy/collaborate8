import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { GraduationCap, Minus, Monitor, Plus, Users } from "lucide-react";
import TopBanner from "@/components/TopBanner";
import FooterResources from "@/components/FooterResources";
import FooterContact from "@/components/FooterContact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import nfmLogo from "@/assets/pledge/nfm-logo.svg";
import nfmLogoFooter from "@/assets/pledge/nfm-logo-footer.svg";
import collabor8Logo from "@/assets/pledge/collabor8-logo.svg";
import classroomPhoto from "@/assets/pledge/classroom.jpg";
import sarahHawkins from "@/assets/pledge/sarah-hawkins.webp";
import trustpilotLogo from "@/assets/pledge/trustpilot-logo.svg";
import trustpilotStars from "@/assets/pledge/trustpilot-stars.svg";

// Jade's v7 form asks "Which pack will you share?". submit-pledge saves that as packChoice
// (parent, staff or both) and the optional school staff session as staffSession.
// The parent pack also keeps the older "Share the parent pack" option for existing reports.
const PACK_OPTIONS = [
  { value: "parent", label: "The parent pack" },
  { value: "staff", label: "The staff pack" },
  { value: "both", label: "Both packs" },
] as const;

const OTHER_WAYS = [
  "Display the poster or QR code",
  "Mention it in a newsletter or post",
] as const;

const ORG_TYPES = [
  "School",
  "Academy trust",
  "Council or family hub",
  "Charity or community group",
  "Other",
] as const;

const NAVY_BTN =
  "h-auto rounded-full bg-[#00456B] px-6 py-3 text-base font-extrabold text-white transition-all hover:bg-[#003654] active:scale-95";
const GHOST_BTN =
  "h-auto rounded-full border-2 border-[#00456B] bg-transparent px-6 py-3 text-base font-extrabold text-[#00456B] transition-all hover:bg-[#EAF6FC] active:scale-95";
const YELLOW_BTN =
  "h-auto rounded-full bg-[#FFD600] px-8 py-3.5 text-base font-extrabold text-[#1B2B33] transition-all hover:bg-[#F2CB00] active:scale-95 disabled:opacity-60";
const EYEBROW = "text-xs font-extrabold uppercase tracking-[0.1em] text-[#006A99]";
const CHOICE =
  "flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] border-[#CFE0E8] bg-white p-3.5 text-sm leading-snug text-[#1B2B33] transition-colors has-[[data-state=checked]]:border-[#00456B] has-[[data-state=checked]]:bg-[#EAF6FC]";

const BrandLockup = ({ footer = false }: { footer?: boolean }) => (
  <div className="flex items-center gap-3">
    <img
      src={footer ? nfmLogoFooter : nfmLogo}
      alt={footer ? "National Family Mediation logo" : "National Family Mediation logo: Turn arguments into agreements"}
      className="h-16 w-auto sm:h-20"
      width={122}
      height={80}
    />
    <span className={`text-sm font-bold ${footer ? "text-[#DCE8EE]" : "text-[#46555C]"}`}>with</span>
    <span className="inline-flex items-center rounded-full border-[1.5px] border-[#D4A017] bg-[#F7F3E6] px-3 py-1.5">
      <img src={collabor8Logo} alt="Collabor8 logo" className="h-6 w-auto" width={80} height={24} />
    </span>
  </div>
);

const PlusMinus = ({ small = false, c8 = false }: { small?: boolean; c8?: boolean }) => (
  <span
    aria-hidden="true"
    className={`relative flex shrink-0 items-center justify-center rounded-full ${
      small ? "h-7 w-7" : "h-9 w-9"
    } ${c8 ? "bg-[#D4A017] text-[#1A1A18]" : "bg-[#FFD600] text-[#00456B]"}`}
  >
    <Plus className={`${small ? "h-4 w-4" : "h-5 w-5"} group-open:hidden`} strokeWidth={3} />
    <Minus className={`${small ? "h-4 w-4" : "h-5 w-5"} hidden group-open:block`} strokeWidth={3} />
  </span>
);

const NumberDot = ({ n }: { n: string }) => (
  <span
    aria-hidden="true"
    className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-[#0097D0] text-sm font-extrabold text-white"
  >
    {n}
  </span>
);

const FamiliesChange = () => {
  const [name, setName] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [email, setEmail] = useState("");
  const [orgType, setOrgType] = useState("");
  const [familiesReach, setFamiliesReach] = useState("");
  const [postcode, setPostcode] = useState("");
  const [pack, setPack] = useState("");
  const [otherWays, setOtherWays] = useState<string[]>([]);
  const [staffSession, setStaffSession] = useState(false);
  const [consent, setConsent] = useState(false);
  const [publicListing, setPublicListing] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleOtherWay = (option: string, checked: boolean) => {
    setOtherWays((prev) =>
      checked ? [...prev, option] : prev.filter((p) => p !== option)
    );
  };

  const scrollToPledge = () => {
    document.getElementById("pledge")?.scrollIntoView({ behavior: "smooth" });
  };

  // Open a closed "More about the campaign" box when a link points to it (e.g. "See what you get").
  useEffect(() => {
    const openFromHash = () => {
      const id = window.location.hash.slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (target instanceof HTMLDetailsElement) {
        target.open = true;
        target.scrollIntoView();
      }
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !organisation.trim() || !email.trim()) {
      setError("Please complete your name, organisation and email address.");
      return;
    }
    if (!pack) {
      setError("Please choose which pack you will share.");
      return;
    }
    if (!consent) {
      setError("Please agree to the use of your details in connection with your pledge.");
      return;
    }

    const pledgeOptions = [
      ...(pack === "parent" || pack === "both" ? ["Share the parent pack"] : []),
      ...otherWays,
    ];

    setSubmitting(true);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("submit-pledge", {
        body: {
          name: name.trim(),
          organisation: organisation.trim(),
          email: email.trim(),
          orgType: orgType || undefined,
          familiesReach: familiesReach ? Number(familiesReach) : undefined,
          postcode: postcode.trim() || undefined,
          pledgeOptions,
          packChoice: pack,
          staffSession,
          consent,
          publicListing,
          website: honeypot,
        },
      });
      if (invokeError) throw invokeError;
      if (data?.error) throw new Error(data.error);
      setSubmitted(true);
    } catch (err) {
      console.error("Pledge submission failed:", err);
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Something went wrong submitting your pledge. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#1B2B33]">
      <Helmet>
        <title>Make your pledge | When Families Change | National Family Mediation with Collabor8</title>
        <meta
          name="description"
          content="Pledge to share When Families Change guides from National Family Mediation with your school or community."
        />
        <link rel="canonical" href="https://collaborate8.com/families-change" />
        <meta property="og:title" content="Make your pledge | When Families Change | National Family Mediation with Collabor8" />
        <meta
          property="og:description"
          content="Pledge to share When Families Change guides from National Family Mediation with your school or community."
        />
        <meta property="og:url" content="https://collaborate8.com/families-change" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Make your pledge | When Families Change | National Family Mediation with Collabor8" />
        <meta
          name="twitter:description"
          content="Pledge to share When Families Change guides from National Family Mediation with your school or community."
        />
      </Helmet>
      <TopBanner />

      <main id="main" tabIndex={-1} className="focus:outline-none">
        {/* Partner lockup */}
        <div className="border-b border-[#CFE0E8] bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
            <BrandLockup />
            <Button onClick={scrollToPledge} className={`${NAVY_BTN} hidden sm:inline-flex`}>
              Make your pledge
            </Button>
          </div>
        </div>

        {/* Hero */}
        <section className="border-b border-[#CFE0E8] bg-gradient-to-b from-[#EAF6FC] to-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-10 md:grid-cols-[1.05fr_0.95fr] md:gap-12 md:py-14">
            <div>
              <p className="mb-4 inline-block rounded-full border-[1.5px] border-[#0097D0] bg-white px-3.5 py-1 text-sm font-extrabold text-[#00456B]">
                The When Families Change campaign
              </p>
              <h1 className="font-display mb-4 text-4xl font-extrabold leading-[1.1] tracking-tight text-[#00456B] md:text-5xl">
                A little support can make a{" "}
                <span className="bg-[linear-gradient(transparent_62%,#FFD600_62%)]">big difference.</span>
              </h1>
              <p className="mb-6 max-w-[34em] text-lg leading-relaxed text-[#46555C]">
                When parents separate, a child's world can change overnight. Pledge to share
                clear, kind guides from National Family Mediation (NFM) with your school or
                community, so more families know where to turn.
              </p>
              <div role="note" className="mb-6 flex max-w-[34em] flex-col rounded-2xl bg-[#FFD600] px-5 py-3.5 text-[#1B2B33]">
                <b className="text-3xl font-black leading-none text-[#00456B]">Nearly 7 in 10</b>
                <span className="mt-1 text-base font-bold leading-snug">
                  families who used the government's mediation vouchers agreed some or all of
                  their plans without a court battle.
                </span>
                <small className="mt-1 text-[13px] text-[#33403F]">Source: Ministry of Justice, 2023</small>
              </div>
              <div className="mb-6 flex flex-wrap gap-3">
                <Button onClick={scrollToPledge} className={NAVY_BTN}>
                  Make your pledge
                </Button>
                <a href="#get" className={`inline-flex items-center ${GHOST_BTN}`}>
                  See what you get
                </a>
              </div>
              <p className="border-t border-[#CFE0E8] pt-3.5 text-[15px] text-[#46555C]">
                Led by <b className="text-[#00456B]">National Family Mediation</b> (charity no.
                1074796), the largest provider of family mediation in England and Wales. In
                partnership with Collabor8.
              </p>
            </div>

            <div className="relative">
              <img
                src={classroomPhoto}
                alt="A pupil, seen from behind, sitting in a classroom while a teacher stands at the front"
                className="aspect-[4/3] w-full rounded-[22px] border border-[#CFE0E8] object-cover"
                width={1200}
                height={795}
              />
              <div
                role="note"
                className="relative z-10 -mt-8 ml-4 mr-4 rounded-[14px] border-[1.5px] border-l-[6px] border-[#CFE0E8] border-l-[#FFD600] bg-white px-4 py-3 shadow-[0_6px_18px_rgba(0,69,107,0.12)] md:absolute md:-bottom-6 md:-left-4 md:m-0 md:max-w-[300px]"
              >
                <b className="block text-3xl font-black leading-none text-[#00456B]">3.9 million</b>
                <span className="text-[15px] text-[#46555C]">
                  children in Great Britain live in separated families.
                </span>
                <small className="mt-1 block text-[13px] text-[#46555C]">
                  Source: Department for Work and Pensions, GOV.UK, 2026
                </small>
              </div>
            </div>
          </div>
        </section>

        {/* Pledge form + aside */}
        <section id="pledge" aria-labelledby="pledge-h" className="scroll-mt-24 border-b border-[#CFE0E8] bg-[#F7FBFD] px-6 py-12 md:py-14">
          <div className="mx-auto max-w-6xl">
            <div className="mb-7 text-center">
              <p className={EYEBROW}>Take part</p>
              <h2 id="pledge-h" className="font-display mt-2 text-3xl font-extrabold tracking-tight text-[#00456B] md:text-[38px]">
                Make your pledge
              </h2>
              <p className="mt-2 text-base text-[#46555C] md:text-lg">
                Choose the pack you will share, and any other ways to help.
              </p>
            </div>

            <div className="grid items-start gap-7 lg:grid-cols-[1.45fr_1fr]">
              {submitted ? (
                <div role="status" className="rounded-[22px] border-[1.5px] border-[#CFE0E8] bg-white p-8 text-center">
                  <h3 className="font-display text-xl font-semibold text-[#00456B]">
                    Thank you for your pledge.
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#46555C]">
                    Your pledge has been recorded. Thank you for supporting families.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="rounded-[22px] border-[1.5px] border-[#CFE0E8] bg-white p-5 md:p-7"
                  noValidate
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="fc-name" className="font-bold text-[#1B2B33]">
                        Your name <span className="text-[#006A99]">*</span>
                      </Label>
                      <Input
                        id="fc-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full name"
                        autoComplete="name"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="fc-org" className="font-bold text-[#1B2B33]">
                        Organisation name <span className="text-[#006A99]">*</span>
                      </Label>
                      <Input
                        id="fc-org"
                        value={organisation}
                        onChange={(e) => setOrganisation(e.target.value)}
                        placeholder="Organisation"
                        autoComplete="organization"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="fc-email" className="font-bold text-[#1B2B33]">
                        Your email <span className="text-[#006A99]">*</span>
                      </Label>
                      <Input
                        id="fc-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@organisation.org"
                        autoComplete="email"
                        aria-describedby="fc-email-h"
                        required
                      />
                      <p id="fc-email-h" className="text-xs text-[#46555C]">
                        Used only in connection with your pledge.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="fc-type" className="font-bold text-[#1B2B33]">
                        Organisation type
                      </Label>
                      <Select value={orgType} onValueChange={setOrgType}>
                        <SelectTrigger id="fc-type">
                          <SelectValue placeholder="Please select" />
                        </SelectTrigger>
                        <SelectContent>
                          {ORG_TYPES.map((t) => (
                            <SelectItem key={t} value={t}>
                              {t}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <fieldset className="mt-6">
                    <legend className="text-sm font-bold text-[#1B2B33]">
                      Which pack will you share? <span className="text-[#006A99]">*</span>
                    </legend>
                    <p className="mt-1 text-xs text-[#46555C]">Choose one.</p>
                    <RadioGroup
                      value={pack}
                      onValueChange={setPack}
                      className="mt-2 grid gap-2.5 sm:grid-cols-3"
                      aria-required="true"
                    >
                      {PACK_OPTIONS.map((option) => (
                        <label key={option.value} className={`${CHOICE} items-center`}>
                          <RadioGroupItem value={option.value} className="border-[#00456B] text-[#00456B]" />
                          {option.label}
                        </label>
                      ))}
                    </RadioGroup>
                  </fieldset>

                  <details className="group mt-5 rounded-xl border-[1.5px] border-[#CFE0E8]">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 text-base font-extrabold text-[#1B2B33] [&::-webkit-details-marker]:hidden">
                      <span>
                        Other ways to help <span className="font-normal text-[#46555C]">(optional)</span>
                      </span>
                      <PlusMinus small />
                    </summary>
                    <div className="px-3.5 pb-4">
                      <div className="grid gap-5 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="fc-reach" className="font-bold text-[#1B2B33]">
                            Roughly how many families could you reach?{" "}
                            <span className="font-normal text-[#46555C]">(optional)</span>
                          </Label>
                          <Input
                            id="fc-reach"
                            type="number"
                            min={0}
                            inputMode="numeric"
                            value={familiesReach}
                            onChange={(e) => setFamiliesReach(e.target.value)}
                            placeholder="e.g. 500"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="fc-postcode" className="font-bold text-[#1B2B33]">
                            Organisation postcode{" "}
                            <span className="font-normal text-[#46555C]">(optional)</span>
                          </Label>
                          <Input
                            id="fc-postcode"
                            value={postcode}
                            onChange={(e) => setPostcode(e.target.value)}
                            placeholder="e.g. SW1A 1AA"
                            autoComplete="postal-code"
                          />
                        </div>
                      </div>

                      <fieldset className="mt-5">
                        <legend className="text-sm font-bold text-[#1B2B33]">
                          How else will you help? <span className="font-normal text-[#46555C]">(optional)</span>
                        </legend>
                        <p className="mt-1 text-xs text-[#46555C]">Select all that apply.</p>
                        <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                          {OTHER_WAYS.map((option) => (
                            <label key={option} className={CHOICE}>
                              <Checkbox
                                checked={otherWays.includes(option)}
                                onCheckedChange={(checked) => toggleOtherWay(option, checked === true)}
                                className="mt-0.5"
                              />
                              {option}
                            </label>
                          ))}
                        </div>
                      </fieldset>

                      <fieldset className="mt-5">
                        <legend className="text-sm font-bold text-[#1B2B33]">
                          Bonus for schools <span className="font-normal text-[#46555C]">(optional)</span>
                        </legend>
                        <label className="mt-2 flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] border-[#E8D46A] bg-[#FFFBE6] p-3.5 text-sm font-bold leading-snug text-[#1B2B33]">
                          <Checkbox
                            checked={staffSession}
                            onCheckedChange={(checked) => setStaffSession(checked === true)}
                            className="mt-0.5"
                          />
                          Yes, my school would also like a free 40-minute staff session from NFM.
                        </label>
                      </fieldset>
                    </div>
                  </details>

                  {/* Honeypot: hidden from people, attractive to bots. */}
                  <div className="absolute left-[-9999px] top-[-9999px]" aria-hidden="true">
                    <Label htmlFor="fc-website">Website</Label>
                    <Input
                      id="fc-website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  <div className="mt-6 space-y-3 border-t border-[#CFE0E8] pt-5">
                    <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-[#1B2B33]">
                      <Checkbox
                        checked={consent}
                        onCheckedChange={(checked) => setConsent(checked === true)}
                        className="mt-0.5"
                      />
                      <span>
                        I agree to the use of my details in connection with my pledge and the
                        campaign. <span className="text-[#006A99]">*</span>
                        <br />
                        <Link to="/privacy" className="text-[#006A99] underline">
                          Read the privacy policy
                        </Link>
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-[#1B2B33]">
                      <Checkbox
                        checked={publicListing}
                        onCheckedChange={(checked) => setPublicListing(checked === true)}
                        className="mt-0.5"
                      />
                      <span>
                        I'm happy for my organisation to be listed publicly as a campaign
                        supporter. <span className="text-[#46555C]">(optional)</span>
                      </span>
                    </label>
                  </div>

                  <div className="mt-5 flex flex-col items-start gap-2.5">
                    <Button type="submit" disabled={submitting} className={YELLOW_BTN}>
                      {submitting ? "Submitting…" : "Submit my pledge"}
                    </Button>
                    <p className="text-xs leading-relaxed text-[#46555C]">
                      Your details will only be used in connection with the When Families Change
                      campaign. <span className="text-[#006A99]">*</span> means required.
                    </p>
                    {error && (
                      <p role="alert" className="text-sm font-medium text-destructive">
                        {error}
                      </p>
                    )}
                  </div>
                </form>
              )}

              <aside className="flex flex-col gap-4">
                <div className="rounded-[18px] border-[1.5px] border-[#CFE0E8] bg-white px-5 py-5">
                  <h3 className="font-display text-xl font-extrabold text-[#00456B]">What you're pledging</h3>
                  <ul className="mt-4 flex flex-col gap-3 text-[15px] leading-relaxed text-[#1B2B33]">
                    <li className="flex items-start gap-3">
                      <NumberDot n="1" />
                      <span>
                        Share <b>the parent pack</b> with families, or <b>the staff pack</b> with
                        your team, or both. <b>You only need to share one to make your pledge.</b>
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <NumberDot n="2" />
                      <span>
                        <b>Optional extra: spread the word.</b> Put up a poster, share a QR code,
                        or add it to your newsletter.
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="rounded-[18px] border-[1.5px] border-[#CFE0E8] bg-white px-5 py-5">
                  <h3 className="font-display text-xl font-extrabold text-[#00456B]">What happens next?</h3>
                  <ul className="mt-4 flex flex-col gap-3 text-[15px] leading-relaxed text-[#1B2B33]">
                    <li className="flex items-start gap-3">
                      <NumberDot n="1" />
                      <span>
                        <b>Get your resources.</b> The link to the resources is in the email we
                        sent you. If you did not receive it, click here to download.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <NumberDot n="2" />
                      <span>
                        <b>Share within four weeks.</b> By pledging, you agree to share the content
                        within four weeks. You can choose to share the parent pack, the staff
                        pack, or both.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <NumberDot n="3" />
                      <span>
                        <b>Help us reach more families.</b> Every pledge widens the circle of support.
                      </span>
                    </li>
                  </ul>
                </div>

                <div role="note" className="rounded-[18px] border-[1.5px] border-l-[6px] border-[#E8D46A] border-l-[#FFD600] bg-[#FFFBE6] px-5 py-4">
                  <h3 className="font-display text-lg font-extrabold text-[#00456B]">Schools in England: Ofsted</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-[#1B2B33]">
                    Ofsted looks at how schools support pupils' wellbeing and work with families.
                    If you are inspected, you can mention your pledge when you talk about this.
                    There is nothing extra to prepare.
                  </p>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* More about the campaign */}
        <section id="more" aria-labelledby="more-h" className="px-6 py-12 md:py-14">
          <div className="mx-auto max-w-6xl">
            <div className="mb-6 text-center">
              <p className={EYEBROW}>Find out more</p>
              <h2 id="more-h" className="font-display mt-2 text-3xl font-extrabold tracking-tight text-[#00456B] md:text-[38px]">
                More about the campaign
              </h2>
            </div>

            {/* Why it matters */}
            <details id="why" className="group mb-3.5 overflow-hidden rounded-[18px] border-[1.5px] border-l-[6px] border-[#CFE0E8] border-l-[#0097D0] bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 hover:bg-[#EAF6FC] [&::-webkit-details-marker]:hidden">
                <span className="flex flex-col">
                  <span className={EYEBROW}>Why it matters</span>
                  <span className="font-display text-xl font-extrabold leading-tight text-[#00456B] md:text-2xl">
                    Separation can change everything a child knows
                  </span>
                </span>
                <PlusMinus />
              </summary>
              <div className="grid gap-6 px-5 pb-6 pt-1 md:grid-cols-2 md:items-start">
                <p className="text-base leading-relaxed text-[#1B2B33]">
                  Separation can change what children know and are used to: where they sleep,
                  who takes them to school, how holidays work, and how their family feels. Most
                  children will not say what is happening at home, so you may be the first adult
                  to notice.
                </p>
                <figure className="rounded-[22px] border-[1.5px] border-[#CFE0E8] bg-[#EAF6FC] px-5 py-5">
                  <span aria-hidden="true" className="block h-6 font-serif text-6xl leading-[0.6] text-[#0097D0]">
                    &ldquo;
                  </span>
                  <blockquote className="text-lg font-bold leading-relaxed text-[#00456B]">
                    Mediation helps families sit down, talk things through and find a way forward
                    without a long, stressful court battle.
                  </blockquote>
                  <figcaption className="mt-4 flex items-center gap-3.5">
                    <img
                      src={sarahHawkins}
                      alt="Sarah Hawkins, Chief Executive of National Family Mediation"
                      className="h-14 w-14 rounded-full object-cover"
                      width={56}
                      height={56}
                      loading="lazy"
                    />
                    <span className="text-[15px] text-[#46555C]">
                      <b className="block text-[#00456B]">Sarah Hawkins</b>
                      Chief Executive, National Family Mediation
                    </span>
                  </figcaption>
                </figure>
              </div>
            </details>

            {/* What you get */}
            <details id="get" className="group mb-3.5 overflow-hidden rounded-[18px] border-[1.5px] border-l-[6px] border-[#CFE0E8] border-l-[#0097D0] bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 hover:bg-[#EAF6FC] [&::-webkit-details-marker]:hidden">
                <span className="flex flex-col">
                  <span className={EYEBROW}>What you get</span>
                  <span className="font-display text-xl font-extrabold leading-tight text-[#00456B] md:text-2xl">
                    Everything you need, ready to share
                  </span>
                </span>
                <PlusMinus />
              </summary>
              <div className="grid gap-3.5 px-5 pb-6 pt-1 md:grid-cols-2">
                <div className="rounded-2xl border-[1.5px] border-t-[6px] border-[#CFE0E8] border-t-[#0097D0] bg-white p-4">
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF6FC] text-[#00456B]">
                    <Users className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-[#1B2B33]">Parent pack</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-[#46555C]">
                    A short guide for families on agreeing plans for children calmly, and where to get help.
                  </p>
                </div>
                <div className="rounded-2xl border-[1.5px] border-t-[6px] border-[#CFE0E8] border-t-[#0097D0] bg-white p-4">
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF6FC] text-[#00456B]">
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-[#1B2B33]">Staff pack</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-[#46555C]">
                    Divorce and separation information for schools: signs to look for, what to say, and how to help.
                  </p>
                </div>
                <div className="rounded-2xl border-[1.5px] border-[#E8D46A] bg-[#FFFBE6] p-4 md:col-span-2">
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#00456B]">
                    <Monitor className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="mb-2 inline-block rounded-full bg-[#FFD600] px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wider text-[#1B2B33]">
                    Bonus for schools
                  </span>
                  <h3 className="text-lg font-bold text-[#1B2B33]">A free 40-minute staff session from NFM</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-[#46555C]">
                    Your school can get this for free. NFM shows teachers and support staff how
                    mediation helps, how to raise it with parents, and how children can be heard.
                  </p>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#33403F]">
                    If you have indicated above that you also wish to offer your school a
                    40-minute session, we have a number of dates running throughout 2027, and NFM
                    will be in touch with booking links.
                  </p>
                </div>
              </div>
            </details>

            {/* Why National Family Mediation */}
            <details id="trust" className="group mb-3.5 overflow-hidden rounded-[18px] border-[1.5px] border-l-[6px] border-[#CFE0E8] border-l-[#00456B] bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 hover:bg-[#EAF6FC] [&::-webkit-details-marker]:hidden">
                <span className="flex flex-col">
                  <span className={EYEBROW}>Why National Family Mediation</span>
                  <span className="font-display text-xl font-extrabold leading-tight text-[#00456B] md:text-2xl">
                    A charity families can trust
                  </span>
                </span>
                <PlusMinus />
              </summary>
              <div className="bg-[#00456B] px-5 py-6 text-white">
                <div className="grid gap-7 md:grid-cols-[1.1fr_0.9fr] md:items-center">
                  <div>
                    <p className="text-base leading-relaxed">
                      National Family Mediation (NFM) has helped separated families agree plans
                      for their children without going to court for 40 years.
                    </p>
                    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                      {[
                        ["Largest provider", "of family mediation in England and Wales"],
                        ["Over 500 locations", "across England and Wales, plus online"],
                        ["Since 1982", "helping families through separation"],
                        ["Charity no. 1074796", "registered with the Charity Commission"],
                      ].map(([b, rest]) => (
                        <li key={b} className="rounded-[14px] border border-white/20 bg-white/[0.07] px-3.5 py-3 text-[15px]">
                          <b className="block text-xl font-black leading-tight text-[#FFD600]">{b}</b>
                          {rest}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 border-l-4 border-[#FFD600] pl-3.5 text-base">
                      <b>Our Patron:</b> Sir Stephen Cobb, President of the Family Division and
                      head of family justice in England and Wales.
                    </p>
                  </div>
                  <div className="rounded-[20px] bg-white p-6 text-[#1B2B33]">
                    <img
                      src={nfmLogo}
                      alt="National Family Mediation logo: Turn arguments into agreements"
                      className="h-24 w-auto"
                      loading="lazy"
                    />
                    <p className="mt-3 text-base text-[#46555C]">
                      Mediation online or in person. NFM also offers child-inclusive mediation, so
                      children can be heard.
                    </p>
                    <div className="mt-3 border-t border-[#CFE0E8] pt-3">
                      <h3 className="font-bold text-[#00456B]">What does it cost?</h3>
                      <p className="mt-1 text-[15px] leading-relaxed text-[#46555C]">
                        Mediation can be free for families on low incomes who qualify for legal
                        aid. Other parents may be able to get up to £500 towards the cost through
                        the Family Mediation Voucher Scheme.
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#CFE0E8] pt-3.5">
                      <img src={trustpilotLogo} alt="Trustpilot" className="h-6 w-auto" loading="lazy" />
                      <img src={trustpilotStars} alt="TrustScore 4.5 out of 5" className="h-6 w-auto" loading="lazy" />
                      <p className="text-sm text-[#46555C]">
                        <b className="text-[#1B2B33]">Excellent.</b> TrustScore 4.5 out of 5, on
                        Trustpilot, 23 November 2026.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </details>

            {/* Our partner */}
            <details id="partner" className="group mb-3.5 overflow-hidden rounded-[18px] border-[1.5px] border-l-[6px] border-[#CFE0E8] border-l-[#D4A017] bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 hover:bg-[#F7F3E6] [&::-webkit-details-marker]:hidden">
                <span className="flex flex-col">
                  <span className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#7A5A00]">Our partner</span>
                  <span className="font-display text-xl font-extrabold leading-tight text-[#1A1A18] md:text-2xl">
                    In partnership with Collabor8
                  </span>
                </span>
                <PlusMinus c8 />
              </summary>
              <div className="px-5 pb-6 pt-1">
                <div className="flex flex-col items-start gap-4 rounded-2xl border-[1.5px] border-[#D4A017] bg-[#F7F3E6] px-5 py-4 sm:flex-row sm:items-center sm:gap-5">
                  <img src={collabor8Logo} alt="Collabor8 logo" className="h-9 w-auto shrink-0" loading="lazy" />
                  <p className="text-base leading-relaxed text-[#3A3A35]">
                    <b className="text-[#1A1A18]">In partnership with Collabor8.</b> Collabor8
                    gives separated parents a private, shared place to manage child maintenance.
                  </p>
                </div>
              </div>
            </details>
          </div>
        </section>
      </main>

      <footer className="bg-[#0F2A3A] py-9 text-sm text-[#DCE8EE]">
        <div className="mx-auto max-w-6xl px-6">
          <BrandLockup footer />
          <p className="mt-3 text-[15px] text-white">
            <b>When Families Change</b> is a campaign by National Family Mediation (registered
            charity no. 1074796), in partnership with Collabor8.
          </p>
          <p className="mt-2">
            National Family Mediation, 1 Barnfield Crescent, Exeter EX1 1QT.{" "}
            <a href="https://www.nfm.org.uk/" className="underline hover:text-white" rel="noopener">
              nfm.org.uk
            </a>
          </p>
          <p className="mt-2">Page hosted by Collaborate Technologies Ltd, 86-90 Paul Street, London EC2A 4NE.</p>
          <nav aria-label="Legal" className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
            <Link to="/privacy" className="inline-flex min-h-6 items-center hover:text-white hover:underline">Privacy Policy</Link>
            <Link to="/cookies" className="inline-flex min-h-6 items-center hover:text-white hover:underline">Cookie Policy</Link>
            <Link to="/accessibility" className="inline-flex min-h-6 items-center hover:text-white hover:underline">Accessibility</Link>
            <Link to="/terms" className="inline-flex min-h-6 items-center hover:text-white hover:underline">Terms of Service</Link>
            <Link to="/contact" className="inline-flex min-h-6 items-center hover:text-white hover:underline">Contact</Link>
          </nav>
          <FooterResources onDark />
          <FooterContact onDark />
        </div>
      </footer>
    </div>
  );
};

export default FamiliesChange;
