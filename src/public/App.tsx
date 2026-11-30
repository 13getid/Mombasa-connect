import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Check, Compass } from "lucide-react";
import { ThemeToggle } from "../shared/theme/theme";
import { AccountAccess, type AccessMode } from "../shared/auth/AccountAccess";
import { initialTours, tourImages, type TourRecord } from "../admin/tours";
import { featuredTours, initialWebsiteContent, type WebsiteContent } from "../shared/website/content";
import "./index.css";

type Experience = {
  id: string;
  name: string;
  price: string;
  duration: string;
  type: string;
  description: string;
  image: string;
  code?: string;
  featured?: boolean;
};

const originalPresentation: Record<string, { name: string; type: string; code: string }> = {
  "MTD-T-001": { name: "Old Town Heritage Tour", type: "Walking trail", code: "*384*1#" },
  "MTD-T-002": { name: "Tudor Creek Dhow Ride", type: "Maritime sunset sail", code: "*384*2#" },
  "MTD-T-003": { name: "Fort Jesus Experience", type: "Unesco coastal landmark", code: "*384*3#" },
};

const values = [
  {
    number: "01 / ROOTS",
    title: "Locally Guided",
    copy: "Led by people whose families have navigated Old Town’s coral alleys and Tudor Creek’s tides for generations.",
  },
  {
    number: "02 / FAIRNESS",
    title: "Transparent Pricing",
    copy: "Honest, all-inclusive coastal rates in Kenyan Shillings. No tourist markups, no hidden wharf fees.",
  },
  {
    number: "03 / INCLUSION",
    title: "Accessible Booking",
    copy: "Explore a prototype for online booking and USSD access on basic phones.",
  },
];

const ussdSteps = ["Menu", "Tour", "Time", "Guests", "Pay", "SMS"];
const ussdDates = ["Tomorrow, 09:00", "Friday, 14:00", "Saturday, 10:00"];

const Arrow = ({ light = false, compact = false }: { light?: boolean; compact?: boolean }) => (
  <img
    aria-hidden="true"
    className={compact ? "arrow-icon compact" : "arrow-icon"}
    src={light ? "/assets/82091.svg" : compact ? "/assets/7edb0.svg" : "/assets/f3820.svg"}
  />
);

function Header({ onBook, onLogin }: { onBook: () => void; onLogin: () => void }) {
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
  };
  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#top" onClick={close} aria-label="Mombasa Tour Direct home">
          <span className="brand-mark">
            <img src="/assets/logo.png" alt="" />
          </span>
          <span>
            <strong>Mombasa</strong>
            <small>Connect</small>
          </span>
        </a>
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen((value) => !value)}
        >
          <span />
          <span />
          <span />
          <b>{open ? "Close" : "Menu"}</b>
        </button>
        <nav id="main-nav" className={open ? "main-nav is-open" : "main-nav"}>
          <a href="#experiences" onClick={close}>
            Explore tours
          </a>
          <a href="#story" onClick={close}>
            The story
          </a>
          <a href="#offline" onClick={close}>
            Offline access
          </a>
          <a href="#about" onClick={close}>
            About
          </a>
          <a href="#inquiries" onClick={close}>
            Inquiries
          </a>
          <button
            className="main-nav-login"
            type="button"
            onClick={() => {
              close();
              onLogin();
            }}
          >
            Log in
          </button>
        </nav>
        <ThemeToggle />
        <button className="button button-primary header-cta" onClick={onBook}>
          Preview booking
        </button>
      </div>
    </header>
  );
}

function ExperienceCard({
  experience,
  onSelect,
}: {
  experience: Experience;
  onSelect: (experience: Experience) => void;
}) {
  return (
    <article className={experience.featured ? "experience featured" : "experience"}>
      <div className="experience-image">
        <img src={experience.image} alt="" />
        {experience.featured && <span className="image-label">{experience.id === "MTD-T-001" && experience.name === "Old Town Heritage Tour" ? "Featured heritage trail" : "Featured experience"}</span>}
        {experience.code && <span className="ussd-tag">USSD example: {experience.code}</span>}
      </div>
      <div className="experience-title-row">
        <h3>{experience.name}</h3>
        <p className="price">
          {experience.price}
          {experience.featured && <small> / guest</small>}
        </p>
      </div>
      <p className="meta">
        {experience.duration} <i>•</i> {experience.type}
      </p>
      <p className="experience-copy">{experience.description}</p>
      <button className="text-link" onClick={() => onSelect(experience)}>
        {experience.featured ? "View experience & booking preview" : "View experience"}{" "}
        <Arrow compact={!experience.featured} />
      </button>
    </article>
  );
}

function FeaturePhone({ tours }: { tours: TourRecord[] }) {
  const [step, setStep] = useState(0);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [tourId, setTourId] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [guests, setGuests] = useState<number | null>(null);
  const tourOptions = Object.keys(originalPresentation).map((id, index) => ({
    number: index + 1,
    tour: tours.find((tour) => tour.id === id && tour.status === "Published"),
  }));
  const selectedTour = tourOptions.find(({ tour }) => tour?.id === tourId)?.tour;
  const formatPrice = (price: number) => `KES ${price.toLocaleString("en-KE")}`;
  const summary =
    selectedTour && date && guests
      ? [
          selectedTour.name,
          date,
          `${guests} ${guests === 1 ? "guest" : "guests"}`,
          `Total: ${formatPrice(selectedTour.price * guests)}`,
        ]
      : ["Selection unavailable. Go back to review."];
  const screens = [
    {
      title: "Mombasa Tour Direct",
      lines: [
        ...tourOptions.flatMap(({ number, tour }) =>
          tour ? [`${number}. ${tour.name} (${formatPrice(tour.price)})`] : [],
        ),
        ...(tourOptions.some(({ tour }) => tour) ? [] : ["No demo tours available."]),
        ...(selectedTour ? [`Selected: ${selectedTour.name}`] : []),
      ],
      prompt: selectedTour ? "Select a tour or SEND to keep." : "Select a tour (1–3).",
    },
    {
      title: selectedTour?.name ?? "Tour unavailable",
      lines: selectedTour
        ? [`Duration: ${selectedTour.duration}`, `Price: ${formatPrice(selectedTour.price)} / guest`]
        : ["Go back and select an available tour."],
      prompt: "1. Continue   0. Back",
    },
    {
      title: "Choose a date",
      lines: [
        ...ussdDates.map((option, index) => `${index + 1}. ${option}`),
        ...(date ? [`Selected: ${date}`] : []),
      ],
      prompt: date ? "Select or SEND to keep. 0. Back" : "Select option (1–3). 0. Back",
    },
    {
      title: "Number of visitors",
      lines: [
        "Maximum group size: 8",
        "Enter visitors from 1–8",
        ...(guests ? [`Selected: ${guests}`] : []),
      ],
      prompt: guests ? "Select or SEND to keep. 0. Back" : "Number of guests. 0. Back",
    },
    {
      title: "Demo booking",
      lines: summary,
      prompt: "1. Simulate confirmation   0. Back",
    },
    {
      title: "Demo confirmation",
      lines: [...summary, "No booking or payment. No SMS sent."],
      prompt: "0. Back or Restart.",
    },
  ];
  const screen = screens[step];
  const keyLetters: Record<string, string> = {
    "1": "_",
    "2": "ABC",
    "3": "DEF",
    "4": "GHI",
    "5": "JKL",
    "6": "MNO",
    "7": "PQRS",
    "8": "TUV",
    "9": "WXYZ",
    "*": "+",
    "0": "space",
    "#": "shift",
  };

  const press = (key: string) => {
    if (/^[0-9]$/.test(key)) {
      setInput(key);
      setError("");
    } else {
      setInput("");
      setError("Enter a number using the keypad.");
    }
  };
  const back = () => {
    setInput("");
    if (step === 0) {
      setError("Already at the main menu.");
      return;
    }
    setError("");
    setStep((current) => current - 1);
  };
  const reset = () => {
    setStep(0);
    setInput("");
    setError("");
    setTourId(null);
    setDate(null);
    setGuests(null);
  };
  const send = () => {
    if (error && !input && step !== ussdSteps.length - 1) return;
    if (input === "0") {
      back();
      return;
    }
    if (step === ussdSteps.length - 1) {
      reset();
      return;
    }
    const value = Number(input);
    if (step === 0) {
      const option = tourOptions.find(({ number, tour }) => number === value && tour);
      if (input && option?.tour) setTourId(option.tour.id);
      else if (input || !selectedTour) {
        setError("Select an available tour.");
        return;
      }
    } else if (!selectedTour) {
      setError("Tour unavailable. Go back and choose a tour.");
      return;
    } else if (step === 1) {
      if (input !== "1") {
        setError("Enter 1 to continue or 0 to go back.");
        return;
      }
    } else if (step === 2) {
      if (input && value >= 1 && value <= ussdDates.length) setDate(ussdDates[value - 1]);
      else if (input || !date) {
        setError("Choose a date from 1–3.");
        return;
      }
    } else if (step === 3) {
      if (input && value >= 1 && value <= 8) setGuests(value);
      else if (input || !guests) {
        setError("Choose 1–8 guests.");
        return;
      }
    } else if (!date || !guests) {
      setError("Go back and complete the selections.");
      return;
    } else if (input !== "1") {
      setError("Enter 1 to confirm or 0 to go back.");
      return;
    }
    setError("");
    setStep((current) => current + 1);
    setInput("");
  };

  return (
    <div className="simulator">
      <div className="flow-indicators" aria-label={`USSD step ${step + 1} of 6`}>
        {ussdSteps.map((label, index) => (
          <span
            className={index === step ? "active" : index < step ? "complete" : ""}
            key={label}
          >
            {index + 1}. {label}
          </span>
        ))}
      </div>
      <div className="phone">
        <div className="speaker" />
        <div className="screen-bezel">
          <div className="lcd">
            <div className="lcd-status">
              <span>*384*123# · DEMO</span>
              <span>100%</span>
            </div>
            <div className="lcd-body" aria-live="polite">
              <strong>{screen.title}</strong>
              {screen.lines.map((line) => (
                <span key={line}>{line}</span>
              ))}
              <small>{error || screen.prompt}</small>
            </div>
            <div className="lcd-input">
              <b>KEY:</b>
              <span>{input || "—"}</span>
            </div>
          </div>
        </div>
        <div className="soft-keys">
          <button onClick={send}>{step === 5 && input !== "0" ? "Restart" : "Send"}</button>
          <button onClick={back} aria-label="Go back" className="phone-back">
            <img src="/assets/16aaf.svg" alt="" />
          </button>
          <button onClick={reset}>Cancel</button>
        </div>
        <div className="keypad">
          {Object.entries(keyLetters).map(([key, letters]) => (
            <button key={key} onClick={() => press(key)}>
              <b>{key}</b>
              <small>{letters}</small>
            </button>
          ))}
        </div>
        <div className="mic" />
      </div>
      <p className="simulator-help">
        USSD demonstration only; no booking or payment is made and no SMS is sent. Press a digit,
        then <b>SEND</b> <i>•</i> <button onClick={reset}>Reset</button>
      </p>
    </div>
  );
}

function BookingModal({
  selected,
  onClose,
  onAccount,
}: {
  selected: Experience;
  onClose: () => void;
  onAccount: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const previousOverflow = document.body.style.overflow;
    element.showModal();
    element.querySelector<HTMLButtonElement>(".modal-close")?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="modal-backdrop"
      aria-labelledby="booking-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
          return;
        }
        if (event.key !== "Tab") return;
        const controls = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(
            "button:not(:disabled), textarea:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex]:not([tabindex='-1'])",
          ),
        ).filter((control) => control.getClientRects().length > 0);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="booking-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label="Close booking">
          ×
        </button>
        <>
          <div className="modal-image">
            <img src={selected.image} alt="" />
          </div>
          <p className="eyebrow">
            Curated experience{selected.code ? ` · Demo code ${selected.code}` : ""}
          </p>
          <h2 id="booking-title">{selected.name}</h2>
          <p>{selected.description}</p>
          <div className="modal-facts">
            <span>
              <small>Duration</small>
              {selected.duration}
            </span>
            <span>
              <small>From</small>
              {selected.price} / guest
            </span>
          </div>
          <p className="account-booking-note">
            Preview customer account access. Live account and booking services are not connected.
          </p>
          <button className="button button-primary" onClick={onAccount}>
            Preview account access
          </button>
        </>
      </section>
    </dialog>
  );
}

export default function App({ content = initialWebsiteContent, tours = initialTours }: {
  content?: WebsiteContent;
  tours?: TourRecord[];
}) {
  const [booking, setBooking] = useState<Experience | null>(null);
  const [accessMode, setAccessMode] = useState<AccessMode | null>(null);
  const startBooking = () => setAccessMode("signup");
  const experiences: Experience[] = featuredTours(content, tours).map((tour, index) => {
    const original = originalPresentation[tour.id];
    const presentation = original?.name === tour.name ? original : undefined;
    return {
      id: tour.id, name: tour.name, price: `KES ${tour.price.toLocaleString("en-KE")}`,
      duration: tour.duration, type: presentation?.type ?? tour.category,
      description: tour.fullDescription, image: tour.image, code: presentation?.code,
      featured: index === 0,
    };
  });

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText("*384*123#");
    } catch {
      // The code remains visible for manual copying when clipboard access is unavailable.
    }
  };

  return (
    <div id="top">
      <Header onBook={startBooking} onLogin={() => setAccessMode("signin")} />
      <main>
        <section className="hero section-shell">
          <div className="hero-copy">
            <p className="eyebrow">Coastal Swahili journeys · Volume I</p>
            <h1>
              {content.headline} <em>{content.headlineEmphasis}</em>
            </h1>
            <p className="lead">
              {content.description}
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#experiences">
                {content.primaryAction} <Arrow light />
              </a>
              <a className="button button-secondary" href="#offline">
                {content.secondaryAction} · demo <code>*384*123#</code>
              </a>
            </div>
            <div className="hero-meta">
              <span>Curated generational guides</span>
              <i>•</i>
              <span>Transparent coastal rates</span>
              <i>•</i>
              <span>USSD concept preview</span>
            </div>
          </div>
          <figure className="hero-image">
            <img
              src={content.heroImage}
              alt={content.heroImage === "/images/tudor-creek-dhow.jpg" ? "A traditional dhow sailing on the Kenyan coast" : tourImages.find((image) => image.value === content.heroImage)?.label ?? ""}
            />
            {content.heroImage === "/images/tudor-creek-dhow.jpg" && <figcaption>
              <span>
                <em>Tudor Creek, Mombasa · Lat 4.0435° S</em>
                <small>Captain Ali · Sunset dhow crossing</small>
              </span>
              <small>Maritime folio 01</small>
            </figcaption>}
          </figure>
        </section>

        <section className="values">
          <div className="section-shell value-grid">
            {values.map((value) => (
              <article key={value.number}>
                <p className="kicker">{value.number}</p>
                <h3>{value.title}</h3>
                <p>{value.copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="experiences section-shell" id="experiences">
          <header className="section-heading">
            <div>
              <p className="eyebrow">Curated journeys</p>
              <h2>Discover the Coast, Your Way.</h2>
              <p>
                Explore the history, culture and coastline of Mombasa through unhurried
                community-led encounters.
              </p>
            </div>
            <small>Illustrative demo rates · 2025 Series</small>
          </header>
          {experiences.length ? <div className="experience-grid">
            <ExperienceCard experience={experiences[0]} onSelect={setBooking} />
            {experiences.length > 1 && <div className="companion-stack">
              {experiences.slice(1).map((experience) => <ExperienceCard key={experience.id} experience={experience} onSelect={setBooking} />)}
            </div>}
          </div> : <p>No featured experiences are currently available.</p>}
        </section>

        <section className="offline" id="offline">
          <div className="section-shell offline-grid">
            <div className="offline-copy">
              <p className="eyebrow">Inclusive access · USSD concept</p>
              <h2>
                No Smartphone? <em>A Future Option.</em>
              </h2>
              <p className="lead">
                Some of the best experiences should never depend on having the latest phone.
                Explore how a simple mobile booking menu could work in this prototype.
              </p>
              <div className="dial-card">
                <div>
                  <span>Example dial code</span>
                  <small>Demonstration only</small>
                </div>
                <div>
                  <code>*384*123#</code>
                  <button onClick={copyCode}>
                    <img src="/assets/e557d.svg" alt="" />
                    Copy code
                  </button>
                </div>
                <p>
                  This code is illustrative and not connected to a USSD gateway. No real booking,
                  M-Pesa payment or SMS confirmation is processed.
                </p>
              </div>
              <div className="offline-specs">
                <span>
                  <b>Basic phone concept</b>
                  <small>Designed for future offline access.</small>
                </span>
                <span>
                  <b>Booking preview</b>
                  <small>Illustrates a possible booking flow.</small>
                </span>
                <span>
                  <b>SMS concept</b>
                  <small>Shows a sample confirmation.</small>
                </span>
              </div>
            </div>
            <FeaturePhone tours={tours} />
          </div>
        </section>

        <section className="process section-shell" id="story">
          <div className="narrow-heading">
            <p className="eyebrow">The process</p>
            <h2>Your Next Experience in Three Simple Steps.</h2>
          </div>
          <div className="steps">
            <article>
              <em>01</em>
              <h3>Discover</h3>
              <p>
                Find an experience that interests you, curated with licensed local elders and
                captains.
              </p>
              <small>Curated Swahili trails</small>
            </article>
            <article>
              <em>02</em>
              <h3>Book</h3>
              <p>
                Preview the online account journey or explore the USSD simulator. Booking and
                M-Pesa payment services are not connected.
              </p>
              <small>Online & USSD concepts</small>
            </article>
            <article>
              <em>03</em>
              <h3>Explore</h3>
              <p>
                See an example confirmation in the simulator. No booking is made and no SMS is sent.
              </p>
              <small>Illustrative confirmation</small>
            </article>
          </div>
        </section>

        <section className="about" id="about">
          <div className="section-shell">
            <div className="about-copy">
              <p className="eyebrow">The mission</p>
              <h2>{content.aboutTitle}</h2>
              <p>{content.aboutDescription}</p>
              <small>Coast Kenya · Open heritage initiative · Offline booking is a concept</small>
            </div>
          </div>
        </section>

        <section className="guide-onboarding" id="local-guides">
          <div className="section-shell guide-onboarding-inner">
            <div className="guide-onboarding-intro">
              <p className="eyebrow">For the people who know this coast</p>
              <h2>
                Your local knowledge.
                <br />
                <em>Someone's unforgettable day.</em>
              </h2>
              <p>
                Guide with Mombasa Connect. Share the stories, places and traditions you know best,
                with experiences assigned by our local team.
              </p>
              <div className="guide-entry-actions">
                <button className="button button-primary" onClick={() => setAccessMode("guide")}>
                  Tour guide log in <ArrowRight size={17} />
                </button>
                <a className="text-link" href="#guide-qualifications">
                  New to guiding with us? <ArrowRight size={16} />
                </a>
              </div>
              <small>
                Approved guides access their current assignments only. Customer bookings and account
                settings stay separate.
              </small>
            </div>
            <div className="guide-qualifications" id="guide-qualifications">
              <span className="guide-section-icon">
                <Compass size={25} />
              </span>
              <h3>What we're looking for</h3>
              <p>Proposed onboarding criteria, subject to operator review:</p>
              <ul>
                {[
                  "Strong knowledge of Mombasa's heritage, culture or coastal waters.",
                  "Clear communication in English or Kiswahili, with other languages a plus.",
                  "Relevant guiding credentials, permits or vessel qualifications where applicable.",
                  "Safety awareness, reliable availability and respectful guest care.",
                  "Identity and reference checks, plus first-aid training appropriate to the activity.",
                ].map((item) => (
                  <li key={item}>
                    <Check size={16} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p>
                Guide accounts are approved by the operator, not created through customer
                registration. Final requirements depend on the activity and local regulations.
              </p>
              <a
                className="text-link"
                href="mailto:tours@mombasadirect.ke?subject=Guide%20onboarding%20enquiry"
              >
                Enquire about becoming a guide <ArrowRight size={16} />
              </a>
              <small>
                Opens your email app using the site's existing contact address. The operator must
                verify this address before launch.
              </small>
            </div>
          </div>
        </section>

        <section className="final-cta">
          <span className="cta-mark">
            <img src="/assets/logo.png" alt="" />
          </span>
          <h2>
            Your Mombasa Story <em>Starts Here.</em>
          </h2>
          <p>
            From historic streets to beautiful coastal waters, discover Mombasa through the people
            who know it best.
          </p>
          <div>
            <a className="button button-primary" href="#experiences">
              Explore experiences
            </a>
            <a className="button button-secondary" href="#offline">
              Explore the USSD demo
            </a>
          </div>
        </section>
      </main>

      <footer id="inquiries">
        <div className="section-shell">
          <div className="footer-grid">
            <div className="footer-brand">
              <h3>Mombasa Tour Direct</h3>
              <p>
                Curated Swahili maritime journeys, dhow excursions, and historical Old Town trails
                connecting travellers directly with licensed local elders and captains.
              </p>
              <small>Location: Old Town & Tudor Creek, Mombasa, Kenya</small>
            </div>
            <div>
              <h4>Navigation</h4>
              <a href="#top">Home</a>
              <a href="#experiences">Explore Tours</a>
              <a href="#story">The Story</a>
              <a href="#about">About</a>
              <a href="#local-guides">For tour guides</a>
            </div>
            <div>
              <h4>Inquiries</h4>
              <a href="mailto:tours@mombasadirect.ke">tours@mombasadirect.ke</a>
              <a href="tel:+254700123456">+254 700 123 456</a>
              <small>Example contact details · not verified as a live support service</small>
            </div>
            <div>
              <h4>Offline access concept</h4>
              <div className="footer-code">
                <code>*384*123#</code>
                <small>Example code · not connected</small>
              </div>
            </div>
          </div>
          <div className="colophon">
            <span>
              Built for Innovate Mombasa Hackathon. USSD is a frontend concept, not a connected service.
            </span>
            <span>© 2025 Mombasa Tour Direct.</span>
          </div>
        </div>
      </footer>
      {accessMode && <AccountAccess initialMode={accessMode} onClose={() => setAccessMode(null)} />}
      {booking && (
        <BookingModal
          selected={booking}
          onClose={() => setBooking(null)}
          onAccount={() => {
            setBooking(null);
            setAccessMode("signup");
          }}
        />
      )}
    </div>
  );
}
