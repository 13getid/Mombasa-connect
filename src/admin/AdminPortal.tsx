import './admin.css';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import BookingsManagement, { formatBookingDate, type BookingRecord } from "./BookingsManagement";
import BookingDetails from "./BookingDetails";
import GuideAssignment from "./GuideAssignment";
import ToursManagement from "./ToursManagement";
import TourEditor from "./TourEditor";
import GuidesManagement from "./GuidesManagement";
import GuideDetails from "./GuideDetails";
import CustomersManagement from "./CustomersManagement";
import CustomerDetails from "./CustomerDetails";
import AvailabilityManagement from "./AvailabilityManagement";
import PaymentsManagement from "./PaymentsManagement";
import USSDActivity from "./USSDActivity";
import ReportsAnalytics from "./ReportsAnalytics";
import WebsiteContent from "./WebsiteContent";
import SettingsManagement from "./SettingsManagement";
import ActivityLogs from "./ActivityLogs";
import { bookingActivities, createActivity, settingsActivity, tourActivity, websiteActivity, type Activity as ActivityRecord, type ActivityDraft } from "./activity";
import { initialAdminSettings, visibleDemoNotifications, type AdminSettings, type DemoNotification } from "./settings";
import { initialWebsiteContent, type WebsiteContent as WebsiteContentRecord } from "../shared/website/content";
import { deriveCustomers } from "./customers";
import { initialTours, type TourRecord } from "./tours";
import { changeBookingGuide, changeBookingStatus } from "./booking-rules";
import { canChangeGuideStatus, demoGuides, type GuideRecord } from "./guides";
import { ThemeToggle } from "../shared/theme/theme";
import {
  Activity,
  ArrowRight,
  Bell,
  CalendarRange,
  ChevronRight,
  Clock3,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelsTopLeft,
  Plus,
  Search,
  Settings,
  Smartphone,
  TicketCheck,
  TriangleAlert,
  Users,
  X,
  Compass,
  ChartNoAxesColumnIncreasing,
} from "lucide-react";

const navGroups = [
  {
    label: "Workspace",
    items: [
      ["Overview", LayoutDashboard],
      ["Bookings", TicketCheck],
      ["Tours & Experiences", Compass],
      ["Guides", Users],
      ["Customers", Users],
    ],
  },
  {
    label: "Operations",
    items: [
      ["Availability & Scheduling", CalendarRange],
      ["Payments", CreditCard],
      ["USSD Activity", Smartphone],
    ],
  },
  { label: "Insights", items: [["Reports & Analytics", ChartNoAxesColumnIncreasing]] },
  {
    label: "Configuration",
    items: [
      ["Website Content", PanelsTopLeft],
      ["Settings", Settings],
      ["Activity Logs", Activity],
    ],
  },
] as const;

const kpis = [
  { label: "Total bookings", value: "248", support: "+12% compared with previous period", icon: TicketCheck, tone: "positive" },
  { label: "Pending bookings", value: "18", support: "6 require attention today", icon: Clock3, tone: "attention" },
  { label: "Active tours", value: "12", support: "Published experiences", icon: Compass, tone: "neutral" },
  { label: "Registered guides", value: "26", support: "21 currently approved", icon: Users, tone: "neutral" },
  { label: "Total customers", value: "384", support: "Registered accounts", icon: Users, tone: "neutral" },
  { label: "Revenue collected", value: "KES 486,500", support: "+8.4% compared with previous period", icon: CreditCard, tone: "positive" },
] as const;

const initialBookings: BookingRecord[] = [
  { ref: "MTD-1024", customer: "Amina Hassan", phone: "+254 712 340 118", experience: "Old Town Heritage Tour", date: "2026-11-14", guests: 2, source: "Website", amount: 3000, payment: "Paid", status: "Confirmed", assignedGuideId: "MTD-G-0117" },
  { ref: "MTD-1023", customer: "James Mwangi", phone: "+254 722 410 927", experience: "Tudor Creek Dhow Ride", date: "2026-11-14", guests: 3, source: "USSD", amount: 4500, payment: "Pending", status: "Pending", assignedGuideId: null },
  { ref: "MTD-1022", customer: "Sarah Kimani", phone: "+254 733 852 011", experience: "Fort Jesus Experience", date: "2026-11-15", guests: 2, source: "Website", amount: 2000, payment: "Paid", status: "Confirmed", assignedGuideId: null },
  { ref: "MTD-1021", customer: "Daniel Otieno", phone: "+254 701 774 209", experience: "Old Town Heritage Tour", date: "2026-11-15", guests: 2, source: "USSD", amount: 3000, payment: "Pending", status: "Pending", assignedGuideId: null },
  { ref: "MTD-1020", customer: "Grace Wanjiku", phone: "+254 710 932 460", experience: "Tudor Creek Dhow Ride", date: "2026-11-16", guests: 3, source: "Website", amount: 4500, payment: "Paid", status: "Completed", assignedGuideId: "MTD-G-0129" },
  { ref: "MTD-1019", customer: "Peter Kamau", phone: "+254 745 220 191", experience: "Fort Jesus Experience", date: "2026-11-21", guests: 4, source: "Website", amount: 4000, payment: "Failed", status: "Rejected", assignedGuideId: null },
  { ref: "MTD-1018", customer: "Fatma Ali", phone: "+254 728 665 104", experience: "Old Town Heritage Tour", date: "2026-11-22", guests: 2, source: "USSD", amount: 3000, payment: "Refunded", status: "Cancelled", assignedGuideId: null },
  { ref: "MTD-1017", customer: "Brian Otieno", phone: "+254 719 306 841", experience: "Tudor Creek Dhow Ride", date: "2026-11-23", guests: 2, source: "Website", amount: 3000, payment: "Paid", status: "Confirmed", assignedGuideId: null },
];

const experiences = [
  { name: "Old Town Heritage Tour", bookings: 96, price: "KES 1,500", image: "/images/old-town-street.jpg" },
  { name: "Fort Jesus Experience", bookings: 71, price: "KES 1,200", image: "/images/fort-jesus.jpg" },
  { name: "Tudor Creek Dhow Ride", bookings: 81, price: "KES 2,500", image: "/images/tudor-creek-dhow.jpg" },
];

type ModalState = { title: string; description: string } | null;
type AdminPage = "Overview" | "Bookings" | "BookingDetails" | "GuideAssignment" | "Tours" | "TourEditor" | "Guides" | "GuideDetails" | "Customers" | "CustomerDetails" | "Availability" | "Payments" | "USSD Activity" | "Reports & Analytics" | "Website Content" | "Settings" | "Activity Logs";
type BookingOrigin = "Bookings" | "CustomerDetails" | "GuideDetails" | "Availability" | "Payments" | "USSD Activity";

const PublicWebsite = lazy(() => import("../public/App"));

function StatusBadge({ status }: { status: string }) {
  return <span className={`admin-status ${status.toLowerCase()}`}>{status}</span>;
}

function TourDiscardDialog({ onStay, onDiscard, returnFocus }: { onStay: () => void; onDiscard: () => void; returnFocus: HTMLElement | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  const stay = () => {
    dialog.current?.close();
    if (returnFocus?.isConnected) returnFocus.focus();
    onStay();
  };
  return <dialog ref={dialog} className="admin-modal tour-discard-dialog" aria-labelledby="tour-discard-title" aria-describedby="tour-discard-description" onCancel={(event) => { event.preventDefault(); stay(); }} onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); stay(); } }}>
    <h2 id="tour-discard-title">Discard unsaved tour changes?</h2>
    <p id="tour-discard-description">Your changes have not been saved. Stay to continue editing, or discard them and leave.</p>
    <div className="tour-discard-actions">
      <button type="button" className="admin-primary-button" autoFocus onClick={stay}>Stay and continue editing</button>
      <button type="button" className="booking-danger-button" onClick={onDiscard}>Discard changes and leave</button>
    </div>
  </dialog>;
}

function Sidebar({ activeItem, onNavigate, onLogout, mobileNavOpen }: { activeItem: string; onNavigate: (label: string) => void; onLogout: () => void; mobileNavOpen: boolean }) {
  return (
    <aside className={mobileNavOpen ? "admin-sidebar nav-open" : "admin-sidebar"}>
      <a className="admin-brand" href="/admin" aria-label="Mombasa Connect administration">
        <span className="admin-brand-mark"><img src="/assets/logo.png" alt="" /></span>
        <span><strong>Mombasa Connect</strong><small>Administration</small></span>
      </a>
      <nav aria-label="Administration navigation">
        {navGroups.map((group) => (
          <div className="admin-nav-group" key={group.label}>
            <p>{group.label}</p>
            {group.items.map(([label, Icon]) => (
              <button key={label} type="button" className={label === activeItem ? "active" : ""} aria-current={label === activeItem ? "page" : undefined} onClick={() => onNavigate(label)}>
                <Icon size={17} strokeWidth={1.7} /><span>{label}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="admin-sidebar-profile">
        <span className="admin-avatar">PA</span>
        <div><b>Platform Administrator</b><small>Super Admin</small></div>
        <button type="button" onClick={onLogout} aria-label="Log out"><LogOut size={17} /></button>
      </div>
    </aside>
  );
}

function Topbar({ trail, query, onQuery, onNotifications, onToggleMenu, mobileNavOpen, notificationCount }: { trail: string[]; query: string; onQuery: (value: string) => void; onNotifications: () => void; onToggleMenu: () => void; mobileNavOpen: boolean; notificationCount: number }) {
  const [profileOpen, setProfileOpen] = useState(false);
  return (
    <header className="admin-topbar">
      <button className="admin-mobile-menu" type="button" onClick={onToggleMenu} aria-label="Toggle navigation" aria-expanded={mobileNavOpen}><Menu size={19} /></button>
      <div className="admin-breadcrumb"><span>Administration</span>{trail.map((crumb, index) => <span key={crumb} className="admin-breadcrumb-part"><i>/</i>{index === trail.length - 1 ? <b>{crumb}</b> : <span>{crumb}</span>}</span>)}</div>
      <label className="admin-search">
        <Search size={17} />
        <input aria-label="Search bookings, tours or customers" value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Search bookings, tours or customers..." />
        {query && <button type="button" onClick={() => onQuery("")} aria-label="Clear search"><X size={15} /></button>}
      </label>
      <ThemeToggle />
      <button className="admin-notification" type="button" onClick={onNotifications} aria-label={`Open notifications (${notificationCount} sample items)`}><Bell size={18} />{notificationCount > 0 && <span>{notificationCount}</span>}</button>
      <div className="admin-profile-control">
        <button type="button" onClick={() => setProfileOpen((value) => !value)} aria-expanded={profileOpen}>
          <span className="admin-avatar">PA</span>
          <span><b>Platform Administrator</b><small>Super Admin</small></span>
          <ChevronRight className="profile-chevron" size={14} />
        </button>
        {profileOpen && <div className="admin-profile-menu"><p><b>Platform Administrator</b><small>admin@mombasaconnect.ke</small></p><button type="button" onClick={() => setProfileOpen(false)}>Account settings</button><button type="button" onClick={() => setProfileOpen(false)}>Security preferences</button></div>}
      </div>
    </header>
  );
}

function BookingChart({ period, onPeriod }: { period: "7 days" | "30 days"; onPeriod: (period: "7 days" | "30 days") => void }) {
  const labels = period === "7 days" ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["1 Nov", "6 Nov", "11 Nov", "16 Nov", "21 Nov", "26 Nov", "30 Nov"];
  return (
    <section className="analytics-panel booking-chart-panel">
      <div className="panel-heading"><div><h2>Booking Activity</h2><p>Booking volume over the selected period.</p></div><div className="chart-filter"><button type="button" className={period === "7 days" ? "active" : ""} onClick={() => onPeriod("7 days")}>7 days</button><button type="button" className={period === "30 days" ? "active" : ""} onClick={() => onPeriod("30 days")}>30 days</button></div></div>
      <div className="chart-legend"><span><i className="website" />Website bookings</span><span><i className="ussd" />USSD bookings</span></div>
      <div className="line-chart">
        <div className="axis-labels"><span>40</span><span>30</span><span>20</span><span>10</span><span>0</span></div>
        <div className="chart-canvas"><div className="grid-lines"><i /><i /><i /><i /><i /></div>
          <svg viewBox="0 0 700 210" preserveAspectRatio="none" role="img" aria-label="Booking activity chart">
            <defs><linearGradient id="adminWebsiteFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#168c83" stopOpacity=".18" /><stop offset="1" stopColor="#168c83" stopOpacity="0" /></linearGradient></defs>
            <path className="area" d="M0 160 C75 146 115 102 175 116 S265 72 350 91 S450 47 525 64 S620 31 700 43 L700 210 L0 210Z" />
            <path className="website-line" d="M0 160 C75 146 115 102 175 116 S265 72 350 91 S450 47 525 64 S620 31 700 43" />
            <path className="ussd-line" d="M0 182 C70 171 122 150 175 158 S270 132 350 144 S450 107 525 121 S621 88 700 101" />
            {[ ["0", "160"], ["175", "116"], ["350", "91"], ["525", "64"], ["700", "43"] ].map(([x, y]) => <circle key={x} className="website-dot" cx={x} cy={y} r="4" />)}
          </svg>
          <div className="x-labels">{labels.map((label) => <span key={label}>{label}</span>)}</div>
        </div>
      </div>
    </section>
  );
}

function ChannelChart() {
  return (
    <section className="analytics-panel channel-panel">
      <div className="panel-heading"><div><h2>Booking Channels</h2><p>Where customers are making their reservations.</p></div></div>
      <div className="channel-visual"><div className="donut" role="img" aria-label="68 percent website, 32 percent USSD"><div><strong>248</strong><span>Total bookings</span></div></div>
        <div className="channel-stats"><div><span><i className="website" />Website bookings</span><strong>68%</strong><small>169 reservations</small></div><div><span><i className="ussd" />USSD bookings</span><strong>32%</strong><small>79 reservations</small></div></div>
      </div><p className="demo-note">Demonstration values · Selected period</p>
    </section>
  );
}

function OperationsStrip({ pending }: { pending: number }) {
  const items = [
    { label: "Pending bookings", value: pending, detail: "Sample reservations", tone: "amber" },
    { label: "Active tours", value: 12, detail: "Published experiences", tone: "teal" },
    { label: "Registered guides", value: 26, detail: "21 approved", tone: "ocean" },
  ];
  return (
    <section className="overview-operations">
      <div className="overview-operations-title"><span><Activity size={18} /></span><div><b>Operations at a glance</b><small>Demonstration data</small></div></div>
      <div className="overview-operations-items">
        {items.map((item) => <div key={item.label}><span><i className={item.tone} />{item.label}</span><strong>{item.value}</strong><small>{item.detail}</small></div>)}
      </div>
    </section>
  );
}

function CalendarWidget({ records, onSelectDate }: { records: BookingRecord[]; onSelectDate: (date: string) => void }) {
  const [month, setMonth] = useState(() => new Date(2026, 10, 1));
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const monthLabel = month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, "0")}-`;
  const scheduledDays = new Set(records.filter((record) => record.date.startsWith(monthPrefix) && (record.status === "Pending" || record.status === "Confirmed")).map((record) => Number(record.date.slice(-2))));
  const offset = (month.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = Math.ceil((offset + daysInMonth) / 7) * 7;
  return (
    <section className="overview-calendar" aria-label={`${monthLabel} demonstration tour calendar`}>
      <div className="overview-calendar-heading">
        <div><h2 aria-live="polite">{monthLabel}</h2><p>Select a date to view bookings</p></div>
        <div className="overview-calendar-controls">
          <button type="button" aria-label="Previous month" onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}>&lt;</button>
          <button type="button" aria-label="Next month" onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}>&gt;</button>
        </div>
      </div>
      <div className="overview-calendar-grid">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span className="overview-calendar-weekday" key={day}>{day}</span>)}
        {Array.from({ length: cells }, (_, index) => {
          const day = index - offset + 1;
          const date = `${monthPrefix}${String(day).padStart(2, "0")}`;
          return day > 0 && day <= daysInMonth
            ? <button type="button" key={index} className={scheduledDays.has(day) ? "scheduled" : ""} aria-label={`View bookings for ${formatBookingDate(date)}${scheduledDays.has(day) ? ", scheduled booking" : ""}`} onClick={() => onSelectDate(date)}>{day}</button>
            : <span key={index} aria-hidden="true" />;
        })}
      </div>
      <div className="overview-calendar-key"><i /> Scheduled demo bookings</div>
    </section>
  );
}

function UpcomingTours({ records, tours, onView }: { records: BookingRecord[]; tours: TourRecord[]; onView: () => void }) {
  const upcoming = records
    .filter((record) => record.status === "Pending" || record.status === "Confirmed")
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);
  return (
    <section className="overview-upcoming">
      <div className="panel-heading"><div><h2>Upcoming Tours</h2><p>Next demo departures</p></div><button className="panel-link" type="button" onClick={onView}>View bookings <ArrowRight size={14} /></button></div>
      <div className="overview-upcoming-list">
        {upcoming.map((record) => {
          const experience = tours.find((item) => item.name === record.experience) ?? experiences.find((item) => item.name === record.experience);
          return <article key={record.ref}>
            {experience && <img src={experience.image} alt="" />}
            <div><StatusBadge status={record.status} /><h3>{record.experience}</h3><p>{formatBookingDate(record.date)} · {record.guests} {record.guests === 1 ? "guest" : "guests"}</p></div>
            <button type="button" onClick={onView} aria-label={`View bookings for ${record.experience}`}><ChevronRight size={16} /></button>
          </article>;
        })}
        {upcoming.length === 0 && <p className="overview-upcoming-empty">No scheduled demo departures.</p>}
      </div>
    </section>
  );
}

function NotificationPanel({ onClose, items }: { onClose: () => void; items: DemoNotification[] }) {
  return <><div className="panel-scrim" onClick={onClose} /><aside className="notification-panel"><div className="notification-panel-header"><div><p>Notifications</p><span>{items.length} sample {items.length === 1 ? "item" : "items"}</span></div><button type="button" onClick={onClose} aria-label="Close notifications"><X size={18} /></button></div><div className="notification-panel-list">{items.length ? items.map(({ title, detail, time }) => <article key={title}><span><Bell size={15} /></span><div><b>{title}</b><p>{detail}</p><small>{time} · sample</small></div></article>) : <p className="notification-empty">No sample notifications are visible. Check notification preferences in Settings.</p>}</div><button className="notification-footer" type="button" onClick={onClose}>Close panel</button></aside></>;
}

export default function AdminPortal() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState<AdminPage>("Overview");
  const [records, setRecords] = useState(initialBookings);
  const [tours, setTours] = useState(initialTours);
  const [websiteContent, setWebsiteContent] = useState(initialWebsiteContent);
  const [websiteDirty, setWebsiteDirty] = useState(false);
  const [settings, setSettings] = useState(() => ({ ...initialAdminSettings }));
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [tourDirty, setTourDirty] = useState(false);
  const [pendingTourNavigation, setPendingTourNavigation] = useState<(() => void) | null>(null);
  const tourDialogOpener = useRef<HTMLElement | null>(null);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const activitySequence = useRef(0);
  const [publicPreview, setPublicPreview] = useState(false);
  const [guides, setGuides] = useState(demoGuides);
  const [selectedBookingRef, setSelectedBookingRef] = useState<string | null>(null);
  const [selectedTourId, setSelectedTourId] = useState<string | null>(null);
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);
  const [selectedCustomerKey, setSelectedCustomerKey] = useState<string | null>(null);
  const [bookingOrigin, setBookingOrigin] = useState<BookingOrigin>("Bookings");
  const [guideOrigin, setGuideOrigin] = useState<"Guides" | "Availability">("Guides");
  const [scheduleVisited, setScheduleVisited] = useState(false);
  const [paymentsVisited, setPaymentsVisited] = useState(false);
  const [ussdVisited, setUssdVisited] = useState(false);
  const [bookingDate, setBookingDate] = useState("");
  const [period, setPeriod] = useState<"7 days" | "30 days">("7 days");
  const [modal, setModal] = useState<ModalState>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.replace(/\/+$/, "");
      if (path === "" || path === "/home") {
        if (tourDirty) {
          tourDialogOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          const destination = `${window.location.pathname}${window.location.search}${window.location.hash}`;
          window.history.pushState(null, "", "/admin");
          setPendingTourNavigation(() => () => {
            window.history.pushState(null, "", destination);
            setPublicPreview(true);
          });
          return;
        }
        if (websiteDirty && !window.confirm("Discard unsaved website content changes?")) {
          window.history.pushState(null, "", "/admin");
          return;
        }
        if (settingsDirty && !window.confirm("Discard unsaved demo settings?")) {
          window.history.pushState(null, "", "/admin");
          return;
        }
        setWebsiteDirty(false);
        setSettingsDirty(false);
        setPublicPreview(true);
      }
      else if (path === "/admin") setPublicPreview(false);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [websiteDirty, settingsDirty, tourDirty]);
  useEffect(() => {
    if (!websiteDirty && !settingsDirty && !tourDirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [websiteDirty, settingsDirty, tourDirty]);
  const filteredBookings = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const matches = normalized ? records.filter((booking) => Object.values(booking).join(" ").toLowerCase().includes(normalized)) : records;
    return matches.slice(0, 5);
  }, [query, records]);
  const pendingBookings = records.filter((record) => record.status === "Pending").length;
  const customers = useMemo(() => deriveCustomers(records), [records]);
  const bookingsNeedingGuide = records.filter((record) => (record.status === "Pending" || record.status === "Confirmed") && !record.assignedGuideId).length;
  const openFuture = (label: string) => setModal({ title: label, description: `The ${label} management screen is reserved for a future implementation.` });
  const canLeaveEditor = () => {
    if (page === "Website Content" && websiteDirty) {
      if (!window.confirm("Discard unsaved website content changes?")) return false;
      setWebsiteDirty(false);
    }
    if (page === "Settings" && settingsDirty) {
      if (!window.confirm("Discard unsaved demo settings?")) return false;
      setSettingsDirty(false);
    }
    return true;
  };
  const navigate = (label: string, discardTour = false) => {
    if (label === "Overview" || label === "Bookings" || label === "Tours & Experiences" || label === "Guides" || label === "Customers" || label === "Availability & Scheduling" || label === "Payments" || label === "USSD Activity" || label === "Reports & Analytics" || label === "Website Content" || label === "Settings" || label === "Activity Logs") {
      if (page === "TourEditor" && tourDirty && !discardTour) {
        tourDialogOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setPendingTourNavigation(() => () => navigate(label, true));
        return;
      }
      if (label !== page && !canLeaveEditor()) return;
      setMobileNavOpen(false);
      setPage(label === "Tours & Experiences" ? "Tours" : label === "Availability & Scheduling" ? "Availability" : label);
      if (label === "Availability & Scheduling") setScheduleVisited(true);
      if (label === "Payments") setPaymentsVisited(true);
      if (label === "USSD Activity") setUssdVisited(true);
      setSelectedBookingRef(null);
      setSelectedTourId(null);
      setSelectedGuideId(null);
      setSelectedCustomerKey(null);
      setBookingOrigin("Bookings");
      setGuideOrigin("Guides");
      setQuery("");
      setBookingDate("");
      window.scrollTo({ top: 0 });
    } else {
      openFuture(label);
    }
  };
  const viewBooking = (ref: string, origin: BookingOrigin = "Bookings") => {
    if (!canLeaveEditor()) return;
    setMobileNavOpen(false);
    setSelectedBookingRef(ref);
    setBookingOrigin(origin);
    setPage("BookingDetails");
    if (origin !== "Bookings") setQuery("");
    window.scrollTo({ top: 0 });
  };
  const assignGuide = (ref: string) => {
    if (!canLeaveEditor()) return;
    setMobileNavOpen(false);
    setSelectedBookingRef(ref);
    setPage("GuideAssignment");
    if (page !== "Bookings" && bookingOrigin !== "Bookings") setQuery("");
    window.scrollTo({ top: 0 });
  };
  const createTour = () => {
    if (!canLeaveEditor()) return;
    setMobileNavOpen(false);
    setSelectedTourId(null);
    setPage("TourEditor");
    window.scrollTo({ top: 0 });
  };
  const editTour = (id: string) => {
    if (!canLeaveEditor()) return;
    setMobileNavOpen(false);
    setSelectedTourId(id);
    setPage("TourEditor");
    window.scrollTo({ top: 0 });
  };
  const viewGuide = (id: string, origin: "Guides" | "Availability" = "Guides") => {
    if (!canLeaveEditor()) return;
    setMobileNavOpen(false);
    setSelectedGuideId(id);
    setGuideOrigin(origin);
    setPage("GuideDetails");
    setQuery("");
    window.scrollTo({ top: 0 });
  };
  const viewCustomer = (key: string) => {
    if (!canLeaveEditor()) return;
    setMobileNavOpen(false);
    setSelectedCustomerKey(key);
    setPage("CustomerDetails");
    setQuery("");
    window.scrollTo({ top: 0 });
  };
  const backToCustomer = () => {
    setSelectedBookingRef(null);
    setBookingOrigin("Bookings");
    setPage("CustomerDetails");
    window.scrollTo({ top: 0 });
  };
  const backToBookings = () => {
    setSelectedBookingRef(null);
    setBookingOrigin("Bookings");
    setPage("Bookings");
    window.scrollTo({ top: 0 });
  };
  const backToGuide = () => {
    setSelectedBookingRef(null);
    setBookingOrigin("Bookings");
    setPage("GuideDetails");
    window.scrollTo({ top: 0 });
  };
  const backToSchedule = () => {
    setSelectedBookingRef(null);
    setSelectedGuideId(null);
    setBookingOrigin("Bookings");
    setPage("Availability");
    window.scrollTo({ top: 0 });
  };
  const backToPayments = () => {
    setSelectedBookingRef(null);
    setBookingOrigin("Bookings");
    setPage("Payments");
    window.scrollTo({ top: 0 });
  };
  const backToUssd = () => {
    setSelectedBookingRef(null);
    setBookingOrigin("Bookings");
    setPage("USSD Activity");
    window.scrollTo({ top: 0 });
  };
  const guideTrail = [guideOrigin === "Availability" ? "Availability & Scheduling" : "Guides", "Guide Details"];
  const bookingOriginTrail = bookingOrigin === "GuideDetails" ? guideTrail
    : bookingOrigin === "CustomerDetails" ? ["Customers", "Customer Details"]
    : [bookingOrigin === "Availability" ? "Availability & Scheduling" : bookingOrigin];
  const bookingBackLabel = bookingOrigin === "GuideDetails" ? "Guide Details"
    : bookingOrigin === "CustomerDetails" ? "Customer Details"
    : bookingOrigin === "Availability" ? "Availability & Scheduling"
    : bookingOrigin;
  const bookingSidebarItem = bookingOrigin === "GuideDetails" ? "Guides"
    : bookingOrigin === "CustomerDetails" ? "Customers"
    : bookingOrigin === "Availability" ? "Availability & Scheduling"
    : bookingOrigin;
  const recordActivities = (drafts: ActivityDraft[]) => {
    if (!drafts.length) return;
    const entries = drafts.map((draft) => createActivity(++activitySequence.current, draft));
    setActivities((current) => [...current, ...entries]);
  };
  const changeBookings = (next: BookingRecord[]) => {
    recordActivities(bookingActivities(records, next));
    setRecords(next);
  };
  const updateBookingStatus = (ref: string, status: BookingRecord["status"]): string | null => {
    const booking = records.find((item) => item.ref === ref);
    if (!booking) return `Booking ${ref} is no longer available.`;
    const result = changeBookingStatus(booking, status, guides, settings);
    if (result.error !== null) return result.error;
    const updated = result.booking;
    changeBookings(records.map((item) => item.ref === ref ? updated : item));
    return null;
  };
  const updateBookingGuide = (ref: string, guideId: string | null): string | null => {
    const booking = records.find((item) => item.ref === ref);
    if (!booking) return `Booking ${ref} is no longer available.`;
    const result = changeBookingGuide(booking, guideId, guides);
    if (result.error !== null) return result.error;
    const updated = result.booking;
    changeBookings(records.map((item) => item.ref === ref ? updated : item));
    return null;
  };
  const changeTours = (next: TourRecord[]) => {
    const changes = next.map((tour) => tourActivity(tours.find((item) => item.id === tour.id), tour)).filter((item): item is ActivityDraft => item !== null);
    recordActivities(changes);
    setTours(next);
  };
  const saveWebsiteContent = (next: WebsiteContentRecord) => {
    const activity = websiteActivity(websiteContent, next);
    if (activity) recordActivities([activity]);
    setWebsiteContent(next);
  };
  const saveSettings = (next: AdminSettings) => {
    const activity = settingsActivity(settings, next);
    if (activity) recordActivities([activity]);
    setSettings(next);
  };
  const changeGuideStatus = (id: string, from: GuideRecord["status"], to: GuideRecord["status"]): boolean => {
    const guide = guides.find((item) => item.id === id);
    if (!guide || guide.status !== from || !canChangeGuideStatus(from, to)) return false;
    const type = to === "Approved" && from === "Suspended" ? "Reactivated" : to;
    if (type !== "Approved" && type !== "Rejected" && type !== "Suspended" && type !== "Reactivated") return false;
    recordActivities([{ action: `Guide ${type.toLowerCase()}`, module: "Guides", type, reference: id, details: `Guide status changed from ${from} to ${to}.` }]);
    setGuides((current) => current.map((item) => item.id === id && item.status === from ? { ...item, status: to } : item));
    return true;
  };
  const saveTour = (tour: TourRecord, previousName: string | null) => {
    const activity = tourActivity(tours.find((item) => item.id === tour.id), tour);
    if (activity) recordActivities([activity]);
    setTours((current) => current.some((item) => item.id === tour.id)
      ? current.map((item) => item.id === tour.id ? tour : item)
      : [...current, tour]);
    // Bookings reference tours by name; keep the link intact when a tour is renamed.
    if (previousName && previousName !== tour.name) {
      setRecords((current) => current.map((record) => record.experience === previousName ? { ...record, experience: tour.name } : record));
      setGuides((current) => current.map((guide) => guide.tours.includes(previousName)
        ? { ...guide, tours: guide.tours.map((name) => name === previousName ? tour.name : name) }
        : guide));
    }
    setSelectedTourId(tour.id);
  };

  if (publicPreview) {
    return <>
      <Suspense fallback={<p>Loading public preview…</p>}><PublicWebsite content={websiteContent} tours={tours} /></Suspense>
      <div className="website-preview-banner"><span>Public website preview · demo changes only</span><button type="button" onClick={() => {
        window.history.pushState(null, "", "/admin");
        setPublicPreview(false);
        window.scrollTo({ top: 0 });
      }}>Return to {page === "Website Content" ? "Website Content" : "Admin"}</button></div>
    </>;
  }

  return (
    <div className="admin-app">
      <Sidebar activeItem={page === "Overview" ? "Overview" : page === "BookingDetails" || page === "GuideAssignment" ? bookingSidebarItem : page === "Tours" || page === "TourEditor" ? "Tours & Experiences" : page === "Guides" || page === "GuideDetails" ? "Guides" : page === "Customers" || page === "CustomerDetails" ? "Customers" : page === "Availability" ? "Availability & Scheduling" : page === "Payments" ? "Payments" : page === "USSD Activity" ? "USSD Activity" : page === "Reports & Analytics" ? "Reports & Analytics" : page === "Website Content" ? "Website Content" : page === "Settings" ? "Settings" : page === "Activity Logs" ? "Activity Logs" : "Bookings"} onNavigate={navigate} onLogout={() => openFuture("Secure Logout")} mobileNavOpen={mobileNavOpen} />
      <div className="admin-shell">
        <Topbar trail={
          page === "BookingDetails" ? [...bookingOriginTrail, selectedBookingRef ?? "Booking"]
          : page === "GuideAssignment" ? [...bookingOriginTrail, selectedBookingRef ?? "Booking", "Assign Guide"]
          : page === "Tours" ? ["Tours & Experiences"]
          : page === "TourEditor" ? ["Tours & Experiences", selectedTourId ? tours.find((tour) => tour.id === selectedTourId)?.name ?? selectedTourId : "New Tour"]
          : page === "GuideDetails" ? guideTrail
          : page === "CustomerDetails" ? ["Customers", "Customer Details"]
          : page === "Availability" ? ["Availability & Scheduling"]
          : [page]
        } query={query} onQuery={setQuery} onNotifications={() => setNotificationsOpen(true)} onToggleMenu={() => setMobileNavOpen((value) => !value)} mobileNavOpen={mobileNavOpen} notificationCount={visibleDemoNotifications(settings).length} />
        <main className="admin-content">
          {(page === "Bookings" || ((page === "BookingDetails" || page === "GuideAssignment") && bookingOrigin === "Bookings")) && <div hidden={page !== "Bookings"}><BookingsManagement records={records} guides={guides} onStatusChange={updateBookingStatus} query={query} onQuery={setQuery} initialDate={bookingDate} onViewBooking={viewBooking} onAssignGuide={(ref) => { setBookingOrigin("Bookings"); assignGuide(ref); }} /></div>}
          {scheduleVisited && <div hidden={page !== "Availability"}><AvailabilityManagement records={records} guides={guides} onViewBooking={(ref) => viewBooking(ref, "Availability")} onViewGuide={(id) => viewGuide(id, "Availability")} onAssignGuide={(ref) => { setBookingOrigin("Availability"); assignGuide(ref); }} /></div>}
          {paymentsVisited && <div hidden={page !== "Payments"}><PaymentsManagement records={records} onViewBooking={(ref) => viewBooking(ref, "Payments")} /></div>}
          {ussdVisited && <div hidden={page !== "USSD Activity"}><USSDActivity records={records} guides={guides} onViewBooking={(ref) => viewBooking(ref, "USSD Activity")} /></div>}
          {page === "Overview" ? <>
          <section className="admin-welcome"><div><p className="admin-eyebrow">Platform overview</p><h1>Good morning, Administrator.</h1><p>Here’s what’s happening across Mombasa Connect today.</p></div><div className="welcome-actions"><span><b>Saturday</b><small>14 November 2026 · Demo</small></span><button className="admin-primary-button" type="button" onClick={createTour}><Plus size={16} />Create New Tour</button></div></section>
          <section className="overview-layout">
          <div className="overview-main">
          <div className="section-label"><span>Platform performance</span><small>Illustrative totals · Sample bookings shown below</small></div>
          <section className="overview-kpi-grid">{[kpis[0], kpis[4], kpis[5]].map(({ label, value, support, icon: Icon, tone }) => <article className="kpi-card" key={label}><div className="kpi-heading"><span>{label}</span><i><Icon size={17} /></i></div><strong className={value.length > 8 ? "compact" : ""}>{value}</strong><p className={tone}>{tone === "positive" && <ArrowRight size={12} />}{support}</p></article>)}</section>
          <section className="analytics-grid"><BookingChart period={period} onPeriod={setPeriod} /><ChannelChart /></section>
          <OperationsStrip pending={pendingBookings} />
          <section className="table-panel"><div className="panel-heading"><div><h2>Recent Bookings</h2><p>Latest reservations received across all booking channels.</p></div><button className="panel-link" type="button" onClick={() => navigate("Bookings")}>View All Bookings <ArrowRight size={14} /></button></div>
            <div className="admin-table-wrap"><table><thead><tr><th>Booking ref</th><th>Customer</th><th>Experience</th><th>Date</th><th>Source</th><th>Amount</th><th>Status</th></tr></thead><tbody>{filteredBookings.map((row) => <tr key={row.ref}><td><b>{row.ref}</b></td><td>{row.customer}</td><td>{row.experience}</td><td>{formatBookingDate(row.date)}</td><td><span className={`source ${row.source.toLowerCase()}`}>{row.source}</span></td><td><b>KES {row.amount.toLocaleString("en-KE")}</b></td><td><StatusBadge status={row.status} /></td></tr>)}</tbody></table></div>
            {filteredBookings.length === 0 && <div className="table-empty"><Search size={20} /><b>No matching bookings</b><span>Try a customer name, reference or experience.</span></div>}
          </section>
          <section className="popular-panel overview-popular"><div className="panel-heading"><div><h2>Popular Experiences</h2><p>Booking volume across published tours.</p></div><button className="panel-link" type="button" onClick={() => navigate("Tours & Experiences")}>View all <ArrowRight size={14} /></button></div><div className="popular-list">{experiences.map((experience) => <article key={experience.name}><div className="overview-popular-image"><img src={experience.image} alt="" /><StatusBadge status="Published" /></div><div><h3>{experience.name}</h3><p>{experience.bookings} bookings this period</p><b>{experience.price} <small>per guest</small></b></div></article>)}</div></section>
          </div>
          <aside className="overview-rail">
            <CalendarWidget records={records} onSelectDate={(date) => { navigate("Bookings"); setBookingDate(date); }} />
            <UpcomingTours records={records} tours={tours} onView={() => navigate("Bookings")} />
            <section className="attention-panel"><div className="panel-heading"><div><h2>Needs Your Attention</h2><p>Demonstration items awaiting action.</p></div></div><div className="attention-list">{[{ count: pendingBookings, text: "sample bookings awaiting review", icon: TicketCheck, target: "Bookings" }, { count: guides.filter((guide) => guide.status === "Pending Verification").length, text: "sample guides awaiting verification", icon: Users, target: "Guides" }, { count: bookingsNeedingGuide, text: "bookings requiring guide assignment", icon: TriangleAlert, target: "Bookings" }].map(({ count, text, icon: Icon, target }) => <article key={text}><span className="attention-icon"><Icon size={17} /></span><strong>{count}</strong><p>{text}</p><button type="button" onClick={() => navigate(target)}>Review <ArrowRight size={13} /></button></article>)}</div></section>
          </aside>
          </section>
          </> : page === "Bookings"
            ? null
            : page === "BookingDetails"
            ? <BookingDetails records={records} guides={guides} bookingRef={selectedBookingRef ?? ""} onStatusChange={updateBookingStatus} onGuideChange={updateBookingGuide} onBack={bookingOrigin === "GuideDetails" ? backToGuide : bookingOrigin === "CustomerDetails" ? backToCustomer : bookingOrigin === "Availability" ? backToSchedule : bookingOrigin === "Payments" ? backToPayments : bookingOrigin === "USSD Activity" ? backToUssd : backToBookings} backLabel={bookingBackLabel} onAssignGuide={() => assignGuide(selectedBookingRef ?? "")} />
            : page === "GuideAssignment"
            ? <GuideAssignment records={records} guides={guides} bookingRef={selectedBookingRef ?? ""} onGuideChange={updateBookingGuide} onBack={() => selectedBookingRef ? viewBooking(selectedBookingRef, bookingOrigin) : navigate("Bookings")} />
            : page === "Tours"
            ? <ToursManagement tours={tours} onToursChange={changeTours} bookings={records} onEditTour={editTour} onCreateTour={createTour} />
            : page === "TourEditor"
            ? <TourEditor tours={tours} tourId={selectedTourId} onSave={saveTour} onBack={() => navigate("Tours & Experiences")} onDirtyChange={setTourDirty} />
            : page === "Guides"
            ? <GuidesManagement guides={guides} records={records} onViewGuide={viewGuide} />
            : page === "GuideDetails"
            ? <GuideDetails guide={guides.find((guide) => guide.id === selectedGuideId)} guideId={selectedGuideId ?? ""} records={records} tours={tours} onStatusChange={changeGuideStatus} onBack={guideOrigin === "Availability" ? backToSchedule : () => navigate("Guides")} backLabel={guideOrigin === "Availability" ? "Availability & Scheduling" : "Guides"} onViewBooking={(ref) => viewBooking(ref, "GuideDetails")} />
            : page === "Customers"
            ? <CustomersManagement customers={customers} onViewCustomer={viewCustomer} />
            : page === "Reports & Analytics"
            ? <ReportsAnalytics records={records} tours={tours} guides={guides} />
            : page === "Activity Logs"
            ? <ActivityLogs activities={activities} />
            : page === "Settings"
            ? <SettingsManagement settings={settings} onSave={saveSettings} onDirtyChange={setSettingsDirty} onWebsiteContent={() => navigate("Website Content")} />
            : page === "Website Content"
            ? <WebsiteContent content={websiteContent} tours={tours} onSave={saveWebsiteContent} onDirtyChange={setWebsiteDirty} onPreview={() => {
              window.history.pushState(null, "", "/");
              setPublicPreview(true);
              window.scrollTo({ top: 0 });
            }} />
            : page === "Availability" || page === "Payments" || page === "USSD Activity" ? null
            : <CustomerDetails customer={customers.find((customer) => customer.key === selectedCustomerKey)} onBack={() => navigate("Customers")} onViewBooking={(ref) => viewBooking(ref, "CustomerDetails")} />}
        </main>
      </div>
      {notificationsOpen && <NotificationPanel onClose={() => setNotificationsOpen(false)} items={visibleDemoNotifications(settings)} />}
      {pendingTourNavigation && <TourDiscardDialog returnFocus={tourDialogOpener.current} onStay={() => setPendingTourNavigation(null)} onDiscard={() => {
        const proceed = pendingTourNavigation;
        setPendingTourNavigation(null);
        setTourDirty(false);
        proceed();
      }} />}
      {modal && <div className="modal-scrim" onMouseDown={() => setModal(null)}><section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title" onMouseDown={(event) => event.stopPropagation()}><button className="modal-close" type="button" onClick={() => setModal(null)} aria-label="Close"><X size={18} /></button><span className="modal-symbol"><ArrowRight size={23} /></span><p className="admin-eyebrow">Future admin module</p><h2 id="admin-modal-title">{modal.title}</h2><p>{modal.description}</p><button className="admin-primary-button" type="button" onClick={() => setModal(null)}>{`Return to ${page === "BookingDetails" ? "booking details" : page === "GuideAssignment" ? "guide assignment" : page === "Tours" ? "tours & experiences" : page === "TourEditor" ? "the tour editor" : page.toLowerCase()}`}</button></section></div>}
    </div>
  );
}