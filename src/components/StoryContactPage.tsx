import { useState, type FormEvent } from 'react';
import { ChevronDown, CheckCircle2 } from 'lucide-react';
import type { CmsSiteConfig, RestaurantSettings } from '../types';
import { apiRequest } from '../lib/api';

const HERO_IMAGE = '/src/assets/images/hero_dining_room_1797610729316.jpg';
const CHEF_IMAGE = '/src/assets/images/chef_portrait_1797610731605.jpg';

const FAQS = [
  {
    q: 'Do I need to pre-order the Orchard-Wood Peking Duck?',
    a: 'We roast a curated batch each evening starting at 17:00. Pre-ordering inside your reservation notes guarantees a whole duck carved tableside during peak Friday and Saturday service.',
  },
  {
    q: 'Can you accommodate vegetarian, vegan, or gluten-free menus?',
    a: 'Yes. Our Vegetarian Collection and dedicated tamari-based reductions allow us to build a full multi-course experience. Indicate dietary needs when ordering or booking.',
  },
  {
    q: 'What is the dress code for evening and night dining?',
    a: 'We welcome smart casual to refined evening attire. The courtyard stays softly illuminated year-round with radiant stone flooring.',
  },
  {
    q: 'How does the time-based atmosphere work?',
    a: 'Our digital menu and dining room light adapt naturally across Morning, Afternoon, Evening, and Night windows. You may switch modes manually at any time in the footer or hero bar.',
  },
];

interface StoryContactPageProps {
  settings: RestaurantSettings;
  cms?: CmsSiteConfig | null;
}

export function StoryContactPage({ settings, cms }: StoryContactPageProps) {
  const faqList = cms?.faqs?.filter((f) => f.visible).map((f) => ({ q: f.question, a: f.answer })) || FAQS;
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Private Dining Inquiry');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message }),
      });
      setSent(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="theme-transition min-h-screen pt-24 pb-24">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="border-b border-[var(--border)] pb-10">
          <p className="text-xs font-medium text-[var(--text-muted)]">Our Story & House</p>
          <h1 className="font-display mt-2 text-[clamp(2.25rem,4.5vw,4rem)] font-medium leading-[1.05] text-balance max-w-3xl">
            Architecture, Tea, and Regional Craft Under One Courtyard Roof
          </h1>
        </div>

        {/* Visual Story Split */}
        <div className="mt-12 grid items-stretch gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <img
              src={HERO_IMAGE}
              alt="Courtyard dining room at Qīnglín House"
              referrerPolicy="no-referrer"
              className="shape-organic-1 h-full min-h-[360px] w-full object-cover shadow-lg"
            />
          </div>
          <div className="flex flex-col justify-between gap-8 lg:col-span-5">
            <div className="space-y-5 text-sm leading-relaxed text-[var(--text-muted)]">
              <p>
                Opened in West SoHo as a quiet tribute to Suzhou courtyard tea pavilions, {settings.name} pairs century-old Cantonese and Huaiyang technique with seasonal Northeast produce.
              </p>
              <p>
                Our custom celadon tableware is wheel-thrown in small kilns, designed to keep steamed broths warm while lending cool serenity against smoked oak and natural linen.
              </p>
              <p>
                Every shift—from morning dim sum steamers to late-night Wagyu mapo and Phoenix oolong—has its own temperature, lighting curve, and service tempo.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-6 border-t border-[var(--border)] pt-6 text-xs">
              <div>
                <div className="font-semibold text-[var(--text)]">Address</div>
                <p className="mt-1 text-[var(--text-muted)]">{settings.address}<br />{settings.city}</p>
              </div>
              <div>
                <div className="font-semibold text-[var(--text)]">Direct Line</div>
                <p className="mt-1 font-mono-num text-[var(--text-muted)]">{settings.phone}</p>
                <p className="mt-0.5 break-words text-[var(--text-muted)]">{settings.email}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Chef Monograph */}
        <div className="mt-20 grid items-center gap-12 border-y border-[var(--border)] py-16 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <img
              src={CHEF_IMAGE}
              alt="Executive Chef Liang Wei"
              referrerPolicy="no-referrer"
              className="mx-auto aspect-square w-full max-w-[320px] rounded-full object-cover object-top shadow-lg"
            />
          </div>
          <div className="lg:col-span-8">
            <p className="text-xs font-medium text-[var(--text-muted)]">Executive Chef</p>
            <h2 className="font-display mt-2 text-4xl font-medium">Liang Wei · 梁伟</h2>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--text-muted)]">
              Before founding Qīnglín House, Chef Liang spent nineteen years refining traditional dim sum lamination in Guangzhou and knife-work symmetry in Yangzhou. His philosophy centers on letting fermentation speak softly—using three-year Pixian bean paste, aged Shaoxing wine, and single-estate West Lake teas as architectural notes rather than heavy sauces.
            </p>
          </div>
        </div>

        {/* FAQ & Contact */}
        <div className="mt-20 grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="font-display text-3xl font-medium">Frequently Asked Questions</h2>
            <div className="mt-6 border-t border-[var(--border)]">
              {faqList.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q} className="border-b border-[var(--border)]">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-medium"
                    >
                      <span>{item.q}</span>
                      <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                    </button>
                    {open && (
                      <p className="pb-4 text-sm leading-relaxed text-[var(--text-muted)]">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div id="contact" className="lg:col-span-6 scroll-mt-28">
            <div className="rounded-[34px] border border-[var(--border)] bg-[var(--surface)] p-7 sm:p-9">
              <h2 className="font-display text-3xl font-medium">Contact the House</h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Inquire about private dining in the Jade Salon, press visits, or dietary planning.
              </p>

              {sent ? (
                <div className="mt-8 flex items-start gap-3 border border-[var(--border)] bg-[var(--bg)] p-4 text-sm">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                  <div>
                    <p className="font-semibold">Message received</p>
                    <p className="mt-1 text-[var(--text-muted)]">
                      Our hospitality director will respond to your inquiry shortly.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSent(false)}
                      className="mt-3 text-xs font-semibold text-[var(--accent)] underline"
                    >
                      Send another message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {error && (
                    <div className="border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                      {error}
                    </div>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="cnt-name" className="text-xs font-semibold">Name</label>
                      <input
                        id="cnt-name"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="cnt-email" className="text-xs font-semibold">Email</label>
                      <input
                        id="cnt-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="cnt-subject" className="text-xs font-semibold">Subject</label>
                    <input
                      id="cnt-subject"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="cnt-msg" className="text-xs font-semibold">Message</label>
                    <textarea
                      id="cnt-msg"
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full resize-none border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sending}
                    className="h-11 rounded-full bg-[var(--accent)] px-7 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                  >
                    {sending ? 'Sending…' : 'Send Message'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
